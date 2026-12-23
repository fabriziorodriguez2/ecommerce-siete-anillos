import "server-only";

import { Prisma, type OrderStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { changeStock, recordMovement } from "@/modules/persistence/inventory-service";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { orderIdSchema } from "@/modules/persistence/validation";

class InvalidOrderTransitionError extends Error {}
class OrderStockError extends Error {}
class OrderVariantError extends Error {}

function movementKey(
  orderId: string,
  item: { productId: string; variantId: string | null },
  type: "ORDER_CONFIRMATION" | "ORDER_CANCELLATION",
) {
  const variant = item.variantId ? `:variant:${item.variantId}` : "";
  return `order:${orderId}:product:${item.productId}${variant}:${type}`;
}

/**
 * La reposición vuelve a la variante vendida. Si esa variante ya no existe o el producto cambió de
 * modalidad, las unidades vuelven al producto (saldo sin asignar) para que nadie las pierda.
 */
async function restockTarget(tx: Prisma.TransactionClient, item: { productId: string; variantId: string | null }) {
  if (!item.variantId) return null;
  const variant = await tx.productVariant.findUnique({
    where: { id: item.variantId },
    select: { archivedAt: true, product: { select: { hasVariants: true } } },
  });
  return variant && !variant.archivedAt && variant.product.hasVariants ? item.variantId : null;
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
          if (!item.variantId) {
            // Pedido anterior a que el producto tuviera variantes: no se sabe qué combinación descontar.
            const product = await tx.product.findUniqueOrThrow({ where: { id: item.productId }, select: { hasVariants: true } });
            if (product.hasVariants) throw new OrderVariantError(`${item.nameSnapshot} ahora tiene variantes`);
          }
          const balanceAfter = await changeStock(tx, item, -item.quantity);
          if (balanceAfter === null) throw new OrderStockError(`Stock insuficiente para ${item.skuSnapshot}`);
          await recordMovement(tx, {
            productId: item.productId,
            variantId: item.variantId,
            orderId,
            userId: adminUserId,
            type: "ORDER_CONFIRMATION",
            quantityDelta: -item.quantity,
            balanceAfter,
            idempotencyKey: movementKey(orderId, item, "ORDER_CONFIRMATION"),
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
            const variantId = await restockTarget(tx, item);
            const balanceAfter = await changeStock(tx, { productId: item.productId, variantId }, item.quantity);
            if (balanceAfter === null) throw new Error("No se pudo reponer el stock del pedido");
            await recordMovement(tx, {
              productId: item.productId,
              variantId,
              orderId,
              userId: adminUserId,
              type: "ORDER_CANCELLATION",
              quantityDelta: item.quantity,
              balanceAfter,
              idempotencyKey: movementKey(orderId, item, "ORDER_CANCELLATION"),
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

export { cancelOrder, completeOrder, confirmOrder, InvalidOrderTransitionError, OrderStockError, OrderVariantError };
