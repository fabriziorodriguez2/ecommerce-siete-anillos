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

export { adjustInventory, InsufficientStockError, ProductNotFoundError };
