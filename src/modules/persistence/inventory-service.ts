import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { inventoryAdjustmentSchema } from "@/modules/persistence/validation";

class InsufficientStockError extends Error {}
class ProductNotFoundError extends Error {}

async function adjustInventory(input: unknown, adminUserId: string) {
  const adjustment = inventoryAdjustmentSchema.parse(input);
  const idempotencyKey = `manual:${adjustment.idempotencyKey}`;

  const movement = await withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const existing = await tx.inventoryMovement.findUnique({ where: { idempotencyKey } });
        if (existing) return existing;

        const updated = await tx.product.updateMany({
          where: {
            id: adjustment.productId,
            ...(adjustment.quantityDelta < 0
              ? { stockOnHand: { gte: -adjustment.quantityDelta } }
              : {}),
          },
          data: { stockOnHand: { increment: adjustment.quantityDelta } },
        });

        if (updated.count === 0) {
          const exists = await tx.product.count({ where: { id: adjustment.productId } });
          if (exists === 0) throw new ProductNotFoundError("Producto inexistente");
          throw new InsufficientStockError("El ajuste dejaría stock negativo");
        }

        const product = await tx.product.findUniqueOrThrow({ where: { id: adjustment.productId } });
        return tx.inventoryMovement.create({
          data: {
            productId: product.id,
            userId: adminUserId,
            type: "MANUAL_ADJUSTMENT",
            quantityDelta: adjustment.quantityDelta,
            balanceAfter: product.stockOnHand,
            reason: adjustment.reason,
            idempotencyKey,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  );
  logger.info("inventory_adjustment_completed", {
    movementId: movement.id,
    productId: adjustment.productId,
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

export { adjustInventory, InsufficientStockError, ProductNotFoundError, recordOpeningBalance };
