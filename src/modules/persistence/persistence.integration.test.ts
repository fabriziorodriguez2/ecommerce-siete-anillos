import { randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { authorizeAdminSession } from "@/modules/auth/authorization";
import { decryptAdminSession, encryptAdminSession } from "@/modules/auth/session-token";
import { cancelOrder, completeOrder, confirmOrder, OrderStockError } from "@/modules/persistence/order-service";
import { adjustInventory, InsufficientStockError } from "@/modules/persistence/inventory-service";
import { CatalogConflictError, deleteCategory, deleteProduct } from "@/modules/persistence/catalog-service";
import { addProductImages, moveProductImage, removeProductImage, type MediaPort } from "@/modules/persistence/product-image-service";
import { listPublicProducts } from "@/modules/persistence/public-catalog";
import { createOrderRequest, OrderRequestError } from "@/modules/persistence/order-request-service";
import {
  consumePublicOrderRateLimit,
  PUBLIC_ORDER_MAX_ATTEMPTS,
  PUBLIC_ORDER_WINDOW_MS,
  PublicRateLimitError,
} from "@/modules/security/public-rate-limit";

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("TEST_DATABASE_URL faltante");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const suffix = randomUUID();
const publicSuffix = suffix.slice(0, 8);
let userId = "";
let categoryId = "";
let productId = "";
let createdStoreSettings = false;
const publicThrottleKey = randomUUID().replaceAll("-", "").repeat(2);

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      email: `integration-${suffix}@example.invalid`,
      name: "Integration Admin",
      passwordHash: "integration-only",
    },
  });
  userId = user.id;
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    await prisma.storeSettings.create({
      data: { id: 1, whatsappPhone: "59899111222", whatsappIntro: "Hola, quiero consultar:", updatedById: user.id },
    });
    createdStoreSettings = true;
  }
  const category = await prisma.category.create({
    data: { name: "Integration", slug: `integration-${suffix}` },
  });
  categoryId = category.id;
  const product = await prisma.product.create({
    data: {
      categoryId,
      sku: `INT-${suffix}`.toUpperCase(),
      name: "Integration product",
      slug: `integration-product-${suffix}`,
      description: "Integration test",
      priceMinor: 12345n,
      stockOnHand: 2,
    },
  });
  productId = product.id;
});

afterAll(async () => {
  if (!categoryId || !userId) {
    await prisma.$disconnect();
    return;
  }
  const orders = await prisma.order.findMany({
    where: { items: { some: { product: { categoryId } } } },
    select: { id: true },
  });
  const orderIds = orders.map((order) => order.id);
  await prisma.inventoryMovement.deleteMany({ where: { OR: [{ orderId: { in: orderIds } }, { productId }] } });
  await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } });
  if (createdStoreSettings) await prisma.storeSettings.deleteMany({ where: { updatedById: userId } });
  await prisma.publicThrottle.deleteMany({ where: { keyHash: publicThrottleKey } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

async function createOrder(productIds: Array<{ id: string; sku: string; quantity: number }>, sequence: string) {
  const subtotalMinor = productIds.reduce((total, item) => total + 12345n * BigInt(item.quantity), 0n);
  return prisma.order.create({
    data: {
      publicNumber: `INT-${publicSuffix}-${sequence}`,
      subtotalMinor,
      whatsappPhoneSnapshot: "59800000000",
      items: {
        create: productIds.map((item) => ({
          productId: item.id,
          skuSnapshot: item.sku,
          nameSnapshot: "Integration product",
          unitPriceMinor: 12345n,
          quantity: item.quantity,
          lineTotalMinor: 12345n * BigInt(item.quantity),
        })),
      },
      statusHistory: { create: { toStatus: "AWAITING_CONTACT" } },
    },
  });
}

describe("PostgreSQL persistence and authorization", () => {
  it("enforces unique SKU and non-negative stock in PostgreSQL", async () => {
    await expect(
      prisma.product.create({
        data: {
          categoryId,
          sku: `INT-${suffix}`.toUpperCase(),
          name: "Duplicate",
          slug: `duplicate-${suffix}`,
          description: "Duplicate SKU",
          priceMinor: 100n,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await expect(
      prisma.product.update({ where: { id: productId }, data: { stockOnHand: -1 } }),
    ).rejects.toBeDefined();
  });

  it("encrypts a session and revalidates active user plus password revision", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = process.env.AUTH_SECRET ?? "";
    const token = await encryptAdminSession(
      { sub: user.id, email: user.email, passwordChangedAt: user.passwordChangedAt.toISOString() },
      secret,
    );
    const payload = await decryptAdminSession(token, secret);
    expect(payload).not.toBeNull();
    expect(authorizeAdminSession(payload!, user)).toMatchObject({ id: user.id });
    expect(authorizeAdminSession(payload!, { ...user, isActive: false })).toBeNull();
    expect(
      authorizeAdminSession(payload!, { ...user, passwordChangedAt: new Date(user.passwordChangedAt.getTime() + 1) }),
    ).toBeNull();
  });

  it("confirms concurrently once and cancellation restores stock once", async () => {
    const order = await createOrder([{ id: productId, sku: `INT-${suffix}`.toUpperCase(), quantity: 1 }], "idempotent");
    await Promise.all([confirmOrder(order.id, userId), confirmOrder(order.id, userId)]);

    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockOnHand).toBe(1);
    expect(await prisma.inventoryMovement.count({ where: { orderId: order.id, type: "ORDER_CONFIRMATION" } })).toBe(1);

    await cancelOrder(order.id, userId);
    await cancelOrder(order.id, userId);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockOnHand).toBe(2);
    expect(await prisma.inventoryMovement.count({ where: { orderId: order.id, type: "ORDER_CANCELLATION" } })).toBe(1);
  });

  it("rolls back every item when one product lacks stock", async () => {
    const unavailable = await prisma.product.create({
      data: {
        categoryId,
        sku: `EMPTY-${suffix}`.toUpperCase(),
        name: "Unavailable integration product",
        slug: `unavailable-${suffix}`,
        description: "No stock",
        priceMinor: 12345n,
        stockOnHand: 0,
      },
    });
    const order = await createOrder(
      [
        { id: productId, sku: `INT-${suffix}`.toUpperCase(), quantity: 1 },
        { id: unavailable.id, sku: unavailable.sku, quantity: 1 },
      ],
      "rollback",
    );

    await expect(confirmOrder(order.id, userId)).rejects.toBeInstanceOf(OrderStockError);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockOnHand).toBe(2);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("AWAITING_CONTACT");
    expect(await prisma.inventoryMovement.count({ where: { orderId: order.id } })).toBe(0);
  });

  it("aplica ajustes idempotentes con motivo y nunca permite stock negativo", async () => {
    const key = randomUUID();
    await adjustInventory({ productId, quantityDelta: 3, reason: "Conteo físico", idempotencyKey: key }, userId);
    await adjustInventory({ productId, quantityDelta: 3, reason: "Conteo físico", idempotencyKey: key }, userId);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockOnHand).toBe(5);
    expect(await prisma.inventoryMovement.count({ where: { idempotencyKey: `manual:${key}` } })).toBe(1);
    await expect(adjustInventory({ productId, quantityDelta: -6, reason: "Conteo físico", idempotencyKey: randomUUID() }, userId)).rejects.toBeInstanceOf(InsufficientStockError);
  });

  it("publica, busca y filtra disponibilidad desde PostgreSQL", async () => {
    const active = await prisma.product.create({ data: {
      categoryId, sku: `PUBLIC-${suffix}`.toUpperCase(), name: "Pieza Buscable Integración",
      slug: `public-${suffix}`, description: "Texto único de búsqueda", material: "STONES",
      priceMinor: 250000n, stockOnHand: 1, status: "ACTIVE", isFeatured: true,
    } });
    const hidden = await prisma.product.create({ data: {
      categoryId, sku: `DRAFT-${suffix}`.toUpperCase(), name: "Pieza Buscable Borrador",
      slug: `draft-${suffix}`, description: "Texto único de búsqueda", priceMinor: 100n, status: "DRAFT",
    } });
    const visible = await listPublicProducts({ q: "Buscable", material: ["STONES"], availableOnly: true });
    expect(visible.map((item) => item.id)).toContain(active.id);
    expect(visible.map((item) => item.id)).not.toContain(hidden.id);
  });

  it("persiste, reordena y elimina metadata de imágenes sin llamar Cloudinary real", async () => {
    const removed: string[] = [];
    let sequence = 0;
    const media: MediaPort = {
      async upload() { sequence += 1; return { cloudinaryPublicId: `integration/${suffix}/${sequence}`, secureUrl: `https://res.cloudinary.com/demo/image/upload/image-${sequence}.webp`, width: 800, height: 800, format: "webp" }; },
      async remove(publicId) { removed.push(publicId); },
    };
    const images = [
      ...(await addProductImages(productId, [{}], "Pieza de integración", media)),
      ...(await addProductImages(productId, [{}], "Pieza de integración", media)),
    ];
    expect(images.map((image) => image.sortOrder)).toEqual([0, 1]);
    await moveProductImage(images[1].id, "up");
    expect((await prisma.productImage.findMany({ where: { productId }, orderBy: { sortOrder: "asc" } }))[0]?.id).toBe(images[1].id);
    await removeProductImage(images[0].id, media);
    expect(removed).toContain(images[0].cloudinaryPublicId);
  });

  it("impide borrar historial y permite borrar registros sin referencias", async () => {
    await expect(deleteProduct(productId)).rejects.toBeInstanceOf(CatalogConflictError);
    const disposableCategory = await prisma.category.create({ data: { name: "Disposable", slug: `disposable-${suffix}` } });
    const disposable = await prisma.product.create({ data: { categoryId: disposableCategory.id, sku: `DELETE-${suffix}`.toUpperCase(), name: "Disposable", slug: `delete-${suffix}`, description: "Delete", priceMinor: 1n } });
    await deleteProduct(disposable.id);
    expect(await prisma.product.findUnique({ where: { id: disposable.id } })).toBeNull();
    await deleteCategory(disposableCategory.id);
    expect(await prisma.category.findUnique({ where: { id: disposableCategory.id } })).toBeNull();
  });

  it("crea una sola solicitud idempotente, recalcula snapshots y no descuenta stock", async () => {
    const product = await prisma.product.create({
      data: {
        categoryId,
        sku: `FLOW-${suffix}`.toUpperCase(),
        name: "Producto para flujo",
        slug: `flow-${suffix}`,
        description: "Flujo completo",
        priceMinor: 199900n,
        stockOnHand: 3,
        status: "ACTIVE",
      },
    });
    const idempotencyKey = randomUUID();
    const input = {
      customerName: "Cliente Integración",
      customerPhone: "+598 99 111 222",
      idempotencyKey,
      items: [{ productId: product.id, quantity: 2 }],
      priceMinor: "1",
    };
    const [first, second] = await Promise.all([createOrderRequest(input), createOrderRequest(input)]);
    expect(first.publicNumber).toBe(second.publicNumber);
    expect(first.message).toContain(product.sku);
    expect(first.message).toContain("$ 3.998");

    const orders = await prisma.order.findMany({ where: { publicNumber: first.publicNumber }, include: { items: true, statusHistory: true } });
    expect(orders).toHaveLength(1);
    expect(orders[0]?.subtotalMinor).toBe(399800n);
    expect(orders[0]?.items[0]).toMatchObject({ nameSnapshot: product.name, skuSnapshot: product.sku, unitPriceMinor: 199900n, quantity: 2 });
    expect(orders[0]?.statusHistory).toHaveLength(1);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stockOnHand).toBe(3);

    await expect(createOrderRequest({ ...input, customerName: "Otra persona" })).rejects.toBeInstanceOf(OrderRequestError);
  });

  it("recorre solicitud, confirmación concurrente y cancelación concurrente exactamente una vez", async () => {
    const product = await prisma.product.create({
      data: {
        categoryId,
        sku: `LIFECYCLE-${suffix}`.toUpperCase(),
        name: "Producto ciclo",
        slug: `lifecycle-${suffix}`,
        description: "Ciclo completo",
        priceMinor: 50000n,
        stockOnHand: 1,
        status: "ACTIVE",
      },
    });
    const request = await createOrderRequest({
      customerName: "Cliente Ciclo",
      customerPhone: "59899111222",
      idempotencyKey: randomUUID(),
      items: [{ productId: product.id, quantity: 1 }],
    });
    const order = await prisma.order.findUniqueOrThrow({ where: { publicNumber: request.publicNumber } });
    await Promise.all([confirmOrder(order.id, userId, "Contacto verificado"), confirmOrder(order.id, userId, "Contacto verificado")]);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stockOnHand).toBe(0);
    expect(await prisma.inventoryMovement.count({ where: { orderId: order.id, type: "ORDER_CONFIRMATION" } })).toBe(1);

    await Promise.all([cancelOrder(order.id, userId, "Cancelación solicitada"), cancelOrder(order.id, userId, "Cancelación solicitada")]);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stockOnHand).toBe(1);
    expect(await prisma.inventoryMovement.count({ where: { orderId: order.id, type: "ORDER_CANCELLATION" } })).toBe(1);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CANCELLED");
  });

  it("completa una orden confirmada de forma idempotente sin volver a tocar inventario", async () => {
    const product = await prisma.product.create({
      data: {
        categoryId,
        sku: `COMPLETE-${suffix}`.toUpperCase(),
        name: "Producto completado",
        slug: `complete-${suffix}`,
        description: "Finalización",
        priceMinor: 75000n,
        stockOnHand: 2,
        status: "ACTIVE",
      },
    });
    const request = await createOrderRequest({
      customerName: "Cliente Final",
      customerPhone: "59899111222",
      idempotencyKey: randomUUID(),
      items: [{ productId: product.id, quantity: 1 }],
    });
    const order = await prisma.order.findUniqueOrThrow({ where: { publicNumber: request.publicNumber } });
    await confirmOrder(order.id, userId, "Confirmado");
    await completeOrder(order.id, userId, "Entregado");
    await completeOrder(order.id, userId, "Entregado");
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("COMPLETED");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stockOnHand).toBe(1);
    expect(await prisma.orderStatusHistory.count({ where: { orderId: order.id, toStatus: "COMPLETED" } })).toBe(1);
  });

  it("limita solicitudes públicas de forma persistente y libera la ventana vencida", async () => {
    const start = new Date("2026-11-24T12:00:00.000Z");
    for (let attempt = 0; attempt < PUBLIC_ORDER_MAX_ATTEMPTS; attempt += 1) {
      await consumePublicOrderRateLimit(publicThrottleKey, start);
    }
    await expect(consumePublicOrderRateLimit(publicThrottleKey, start)).rejects.toBeInstanceOf(PublicRateLimitError);
    await expect(
      consumePublicOrderRateLimit(publicThrottleKey, new Date(start.getTime() + PUBLIC_ORDER_WINDOW_MS + 1)),
    ).resolves.toBeUndefined();
  });
});
