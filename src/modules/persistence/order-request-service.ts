import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/integrations/whatsapp/message";
import { getPrisma } from "@/lib/db/prisma";
import type { OrderContinuation } from "@/modules/orders/types";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { orderRequestInputSchema } from "@/modules/persistence/validation";

type OrderRequestErrorCode =
  | "CONFIGURATION_MISSING"
  | "PRODUCT_UNAVAILABLE"
  | "INSUFFICIENT_STOCK"
  | "IDEMPOTENCY_CONFLICT"
  | "MESSAGE_TOO_LONG";

class OrderRequestError extends Error {
  constructor(readonly code: OrderRequestErrorCode, message: string) {
    super(message);
  }
}

type CreatedOrderRecord = Prisma.OrderGetPayload<{ include: { items: true } }>;

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function publicOrderNumber() {
  return `SA-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}

function fingerprint(input: ReturnType<typeof orderRequestInputSchema.parse>) {
  return sha256(JSON.stringify({
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerAddress: input.customerAddress,
    items: [...input.items].sort((a, b) => a.productId.localeCompare(b.productId)),
  }));
}

function assertSameRequest(order: CreatedOrderRecord, expectedFingerprint: string) {
  if (order.requestFingerprint !== expectedFingerprint) {
    throw new OrderRequestError("IDEMPOTENCY_CONFLICT", "La referencia de reintento ya fue usada por otra solicitud.");
  }
  return order;
}

function toContinuation(order: CreatedOrderRecord): OrderContinuation {
  if (!order.customerName || !order.customerPhone || !order.customerAddress || !order.whatsappIntroSnapshot) {
    throw new OrderRequestError("CONFIGURATION_MISSING", "La solicitud no tiene datos suficientes para continuar.");
  }
  const message = buildWhatsAppMessage({
    publicNumber: order.publicNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    intro: order.whatsappIntroSnapshot,
    subtotalMinor: order.subtotalMinor.toString(),
    items: order.items.map((item) => ({
      sku: item.skuSnapshot,
      name: item.nameSnapshot,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor.toString(),
    })),
  });
  if (message.length > 3500) {
    throw new OrderRequestError("MESSAGE_TOO_LONG", "El carrito es demasiado extenso para generar el mensaje.");
  }
  return {
    publicNumber: order.publicNumber,
    subtotalMinor: order.subtotalMinor.toString(),
    message,
    whatsappUrl: buildWhatsAppUrl(order.whatsappPhoneSnapshot, message),
  };
}

async function createOrderRequest(rawInput: unknown): Promise<OrderContinuation> {
  const input = orderRequestInputSchema.parse(rawInput);
  const requestKeyHash = sha256(input.idempotencyKey);
  const requestFingerprint = fingerprint(input);
  const prisma = getPrisma();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const order = await withSerializableRetry(() =>
        prisma.$transaction(
          async (tx) => {
            const existing = await tx.order.findUnique({ where: { requestKeyHash }, include: { items: true } });
            if (existing) return assertSameRequest(existing, requestFingerprint);

            const settings = await tx.storeSettings.findUnique({ where: { id: 1 } });
            if (!settings) {
              throw new OrderRequestError("CONFIGURATION_MISSING", "WhatsApp todavía no está configurado.");
            }

            const productIds = input.items.map((item) => item.productId);
            const products = await tx.product.findMany({
              where: { id: { in: productIds } },
              include: { category: true },
            });
            const productById = new Map(products.map((product) => [product.id, product]));
            let subtotalMinor = 0n;
            const lines = input.items.map((item) => {
              const product = productById.get(item.productId);
              if (!product || product.status !== "ACTIVE" || !product.category.isActive) {
                throw new OrderRequestError("PRODUCT_UNAVAILABLE", "Uno de los productos ya no está disponible.");
              }
              if (product.stockOnHand < item.quantity) {
                throw new OrderRequestError("INSUFFICIENT_STOCK", `No hay disponibilidad suficiente para ${product.name}.`);
              }
              const lineTotalMinor = product.priceMinor * BigInt(item.quantity);
              subtotalMinor += lineTotalMinor;
              return { product, quantity: item.quantity, lineTotalMinor };
            });
            const publicNumber = publicOrderNumber();
            const messagePreview = buildWhatsAppMessage({
              publicNumber,
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              customerAddress: input.customerAddress,
              intro: settings.whatsappIntro,
              subtotalMinor: subtotalMinor.toString(),
              items: lines.map(({ product, quantity }) => ({
                sku: product.sku,
                name: product.name,
                quantity,
                unitPriceMinor: product.priceMinor.toString(),
              })),
            });
            if (messagePreview.length > 3500) {
              throw new OrderRequestError("MESSAGE_TOO_LONG", "El carrito es demasiado extenso para generar el mensaje.");
            }

            return tx.order.create({
              data: {
                publicNumber,
                customerName: input.customerName,
                customerPhone: input.customerPhone,
                customerAddress: input.customerAddress,
                requestKeyHash,
                requestFingerprint,
                subtotalMinor,
                whatsappPhoneSnapshot: settings.whatsappPhone,
                whatsappIntroSnapshot: settings.whatsappIntro,
                items: {
                  create: lines.map(({ product, quantity, lineTotalMinor }) => ({
                    productId: product.id,
                    skuSnapshot: product.sku,
                    nameSnapshot: product.name,
                    unitPriceMinor: product.priceMinor,
                    quantity,
                    lineTotalMinor,
                  })),
                },
                statusHistory: {
                  create: { toStatus: "AWAITING_CONTACT", reason: "Solicitud iniciada desde el carrito público." },
                },
              },
              include: { items: true },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        ),
      );
      return toContinuation(order);
    } catch (error: unknown) {
      if (error instanceof OrderRequestError) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const existing = await prisma.order.findUnique({ where: { requestKeyHash }, include: { items: true } });
        if (existing) return toContinuation(assertSameRequest(existing, requestFingerprint));
        continue;
      }
      throw error;
    }
  }
  throw new Error("No se pudo asignar una referencia única a la solicitud.");
}

export { createOrderRequest, OrderRequestError, type OrderRequestErrorCode };
