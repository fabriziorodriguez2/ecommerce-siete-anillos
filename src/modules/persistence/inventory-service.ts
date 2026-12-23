import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { inventoryAdjustmentSchema } from "@/modules/persistence/validation";

class InsufficientStockError extends Error {}
class ProductNotFoundError extends Error {}
class VariantRequiredError extends Error {}

type StockTarget = { productId: string; variantId?: string | null };

/**
 * Único punto que suma o resta stock. Cada unidad vive en un solo lugar: la variante, o el producto
 * (simple, o saldo todavía sin asignar). Devuelve el saldo resultante, o `null` si no alcanza.
 */
async function changeStock(tx: Prisma.TransactionClient, { productId, variantId }: StockTarget, delta: number) {
  const enough = delta < 0 ? { stockOnHand: { gte: -delta } } : {};
  const data = { stockOnHand: { increment: delta } };
  if (variantId) {
    const updated = await tx.productVariant.updateMany({ where: { id: variantId, productId, archivedAt: null, ...enough }, data });
    if (updated.count !== 1) return null;
    return (await tx.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockOnHand;
  }
  const updated = await tx.product.updateMany({ where: { id: productId, ...enough }, data });
  if (updated.count !== 1) return null;
  return (await tx.product.findUniqueOrThrow({ where: { id: productId } })).stockOnHand;
}

function recordMovement(tx: Prisma.TransactionClient, data: Prisma.InventoryMovementUncheckedCreateInput) {
  return tx.inventoryMovement.create({ data });
}

/** Traslada unidades entre el saldo sin asignar y una variante. Cantidad positiva: hacia la variante. */
async function transferStock(
  tx: Prisma.TransactionClient,
  input: { productId: string; variantId: string; quantity: number; adminUserId: string; reason: string; idempotencyKey: string },
) {
  const { productId, variantId, quantity, reason } = input;
  const common = { productId, userId: input.adminUserId, type: "STOCK_TRANSFER" as const, reason };
  const productBalance = await changeStock(tx, { productId }, -quantity);
  const variantBalance = await changeStock(tx, { productId, variantId }, quantity);
  if (productBalance === null || variantBalance === null) throw new InsufficientStockError("No hay unidades suficientes para trasladar");
  await recordMovement(tx, { ...common, quantityDelta: -quantity, balanceAfter: productBalance, idempotencyKey: `${input.idempotencyKey}:product` });
  await recordMovement(tx, { ...common, variantId, quantityDelta: quantity, balanceAfter: variantBalance, idempotencyKey: input.idempotencyKey });
}

async function adjustInventory(input: unknown, adminUserId: string) {
  const adjustment = inventoryAdjustmentSchema.parse(input);
  const idempotencyKey = `manual:${adjustment.idempotencyKey}`;

  const movement = await withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const existing = await tx.inventoryMovement.findUnique({ where: { idempotencyKey } });
        if (existing) return existing;

        const product = await tx.product.findUnique({
          where: { id: adjustment.productId },
          select: { hasVariants: true, variants: { where: { id: adjustment.variantId ?? undefined, archivedAt: null }, select: { id: true } } },
        });
        if (!product || (adjustment.variantId && !product.variants.length)) throw new ProductNotFoundError("Producto inexistente");
        // En un producto con variantes el saldo sin asignar sólo puede reducirse: lo nuevo entra por la variante.
        if (product.hasVariants ? !adjustment.variantId && adjustment.quantityDelta > 0 : adjustment.variantId) {
          throw new VariantRequiredError("Elegí la variante a ajustar");
        }

        const balanceAfter = await changeStock(tx, adjustment, adjustment.quantityDelta);
        if (balanceAfter === null) throw new InsufficientStockError("El ajuste dejaría stock negativo");
        return recordMovement(tx, {
          productId: adjustment.productId,
          variantId: adjustment.variantId,
          userId: adminUserId,
          type: "MANUAL_ADJUSTMENT",
          quantityDelta: adjustment.quantityDelta,
          balanceAfter,
          reason: adjustment.reason,
          idempotencyKey,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  );
  logger.info("inventory_adjustment_completed", {
    movementId: movement.id,
    productId: adjustment.productId,
    variantId: adjustment.variantId,
    adminUserId,
    balanceAfter: movement.balanceAfter,
  });
  return movement;
}

/**
 * Registra el stock con el que se da de alta un producto. Debe ejecutarse dentro
 * de la misma transacción que crea el producto; la clave única impide duplicarlo.
 */
async function recordOpeningBalance(
  tx: Prisma.TransactionClient,
  input: { productId: string; quantity: number; adminUserId: string },
) {
  if (!Number.isInteger(input.quantity) || input.quantity < 0) {
    throw new RangeError("El stock inicial debe ser un entero no negativo");
  }
  if (input.quantity === 0) return null;

  const product = await tx.product.update({
    where: { id: input.productId },
    data: { stockOnHand: { increment: input.quantity } },
    select: { id: true, stockOnHand: true },
  });
  return tx.inventoryMovement.create({
    data: {
      productId: product.id,
      userId: input.adminUserId,
      type: "OPENING_BALANCE",
      quantityDelta: input.quantity,
      balanceAfter: product.stockOnHand,
      reason: "Stock inicial al crear el producto",
      idempotencyKey: `opening:${product.id}`,
    },
  });
}

export {
  adjustInventory,
  changeStock,
  InsufficientStockError,
  ProductNotFoundError,
  recordMovement,
  recordOpeningBalance,
  transferStock,
  VariantRequiredError,
};
