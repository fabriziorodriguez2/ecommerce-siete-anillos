import "server-only";

import { Prisma, type OrderStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { orderIdSchema } from "@/modules/persistence/validation";

class InvalidOrderTransitionError extends Error {}
class OrderStockError extends Error {}

function movementKey(orderId: string, productId: string, type: "ORDER_CONFIRMATION" | "ORDER_CANCELLATION") {
  return `order:${orderId}:product:${productId}:${type}`;
}

async function appendStatus(
  tx: Prisma.TransactionClient,
  orderId: string,
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  adminUserId: string,
  reason?: string,
) {
  await tx.orderStatusHistory.create({
    data: { orderId, fromStatus, toStatus, userId: adminUserId, reason },
  });
}

async function confirmOrder(rawOrderId: unknown, adminUserId: string, reason?: string) {
  const orderId = orderIdSchema.parse(rawOrderId);
  const result = await withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
        if (order.status === "CONFIRMED" || order.status === "COMPLETED") return order;
        if (order.status !== "AWAITING_CONTACT") throw new InvalidOrderTransitionError("La orden no se puede confirmar");

        const transitioned = await tx.order.updateMany({
          where: { id: orderId, status: "AWAITING_CONTACT" },
          data: { status: "CONFIRMED", confirmedAt: new Date() },
        });
        if (transitioned.count !== 1) throw new InvalidOrderTransitionError("La orden cambió de estado");

        for (const item of order.items) {
          const decremented = await tx.product.updateMany({
            where: { id: item.productId, stockOnHand: { gte: item.quantity } },
            data: { stockOnHand: { decrement: item.quantity } },
          });
          if (decremented.count !== 1) throw new OrderStockError(`Stock insuficiente para ${item.skuSnapshot}`);
          const product = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });
          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              orderId,
              userId: adminUserId,
              type: "ORDER_CONFIRMATION",
              quantityDelta: -item.quantity,
              balanceAfter: product.stockOnHand,
              idempotencyKey: movementKey(orderId, item.productId, "ORDER_CONFIRMATION"),
            },
          });
        }

        await appendStatus(tx, orderId, "AWAITING_CONTACT", "CONFIRMED", adminUserId, reason);
        return tx.order.findUniqueOrThrow({ where: { id: orderId } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  );
  logger.info("order_transition_completed", { orderId, operation: "confirm", status: result.status, adminUserId });
  return result;
}

async function cancelOrder(rawOrderId: unknown, adminUserId: string, reason?: string) {
  const orderId = orderIdSchema.parse(rawOrderId);
  const result = await withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
        if (order.status === "CANCELLED") return order;
        if (order.status === "COMPLETED") throw new InvalidOrderTransitionError("Una orden completada no se puede cancelar");

        const previousStatus = order.status;
        const transitioned = await tx.order.updateMany({
          where: { id: orderId, status: previousStatus },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });
        if (transitioned.count !== 1) throw new InvalidOrderTransitionError("La orden cambió de estado");

        if (previousStatus === "CONFIRMED") {
          for (const item of order.items) {
            const product = await tx.product.update({
              where: { id: item.productId },
              data: { stockOnHand: { increment: item.quantity } },
            });
            await tx.inventoryMovement.create({
              data: {
                productId: item.productId,
                orderId,
                userId: adminUserId,
                type: "ORDER_CANCELLATION",
                quantityDelta: item.quantity,
                balanceAfter: product.stockOnHand,
                idempotencyKey: movementKey(orderId, item.productId, "ORDER_CANCELLATION"),
              },
            });
          }
        }

        await appendStatus(tx, orderId, previousStatus, "CANCELLED", adminUserId, reason);
        return tx.order.findUniqueOrThrow({ where: { id: orderId } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  );
  logger.info("order_transition_completed", { orderId, operation: "cancel", status: result.status, adminUserId });
  return result;
}

async function completeOrder(rawOrderId: unknown, adminUserId: string, reason?: string) {
  const orderId = orderIdSchema.parse(rawOrderId);
  const result = await withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const transitioned = await tx.order.updateMany({
          where: { id: orderId, status: "CONFIRMED" },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        if (transitioned.count !== 1) {
          const current = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
          if (current.status === "COMPLETED") return current;
          throw new InvalidOrderTransitionError("La orden no se puede completar");
        }
        await appendStatus(tx, orderId, "CONFIRMED", "COMPLETED", adminUserId, reason);
        return tx.order.findUniqueOrThrow({ where: { id: orderId } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  );
  logger.info("order_transition_completed", { orderId, operation: "complete", status: result.status, adminUserId });
  return result;
}

export { cancelOrder, completeOrder, confirmOrder, InvalidOrderTransitionError, OrderStockError };
