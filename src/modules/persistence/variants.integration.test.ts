import { randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { createProduct, updateProductWithVariants, updateSizeGuide } from "@/modules/persistence/catalog-service";
import { adjustInventory, VariantRequiredError } from "@/modules/persistence/inventory-service";
import { createOrderRequest } from "@/modules/persistence/order-request-service";
import { cancelOrder, confirmOrder, OrderStockError, OrderVariantError } from "@/modules/persistence/order-service";
import { getPublicProductBySlug, getPublishedSizeGuide } from "@/modules/persistence/public-catalog";
import { VariantConfigurationError } from "@/modules/persistence/variant-service";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }) });
const suffix = randomUUID().slice(0, 8);
let userId = "";
let categoryId = "";
let createdSettings = false;

beforeAll(async () => {
  userId = (await prisma.user.create({ data: { email: `variants-${suffix}@example.invalid`, name: "Variants", passwordHash: "x" } })).id;
  categoryId = (await prisma.category.create({ data: { name: "Variantes", slug: `variantes-${suffix}` } })).id;
  if (!(await prisma.storeSettings.findUnique({ where: { id: 1 } }))) {
    await prisma.storeSettings.create({ data: { id: 1, whatsappPhone: "59899111222", whatsappIntro: "Hola:", updatedById: userId } });
    createdSettings = true;
  }
});

afterAll(async () => {
  const orders = await prisma.order.findMany({ where: { items: { some: { product: { categoryId } } } }, select: { id: true } });
  const ids = orders.map((order) => order.id);
  await prisma.inventoryMovement.deleteMany({ where: { product: { categoryId } } });
  await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: ids } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: ids } } });
  await prisma.order.deleteMany({ where: { id: { in: ids } } });
  await prisma.productVariant.deleteMany({ where: { product: { categoryId } } });
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } });
  await prisma.ringSizeEquivalence.deleteMany();
  await prisma.sizeGuideSettings.deleteMany();
  if (createdSettings) await prisma.storeSettings.deleteMany();
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

const fields = (name: string) => ({
  categoryId, name, slug: `${name.toLowerCase().replaceAll(" ", "-")}-${suffix}`, description: "Prueba", material: "SILVER_925",
  priceMinor: "100000", status: "ACTIVE", isFeatured: false,
});

async function newProduct(name: string, initialStock: number) {
  return createProduct({ ...fields(name), creationKey: randomUUID(), initialStock }, userId);
}

type VariantOverrides = Partial<{ priceMinor: string; stock: number; expectedStock: number; sku: string; isActive: boolean; availability: string; imageIds: string[] }>;

/** Talles 14 y 16 × piedra verde y azul; sólo las combinaciones pedidas. */
function ringConfig(combinations: Record<string, VariantOverrides>, extra: Record<string, unknown> = {}) {
  const [size14, size16, green, blue] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const values: Record<string, string[]> = { "14g": [size14, green], "14b": [size14, blue], "16g": [size16, green], "16b": [size16, blue] };
  const color = (id: string, label: string, colorHex: string) => ({ id, label, colorHex, swatchImageId: null });
  return {
    enabled: true, saveKey: randomUUID(), stockReason: "",
    options: [
      { id: randomUUID(), name: "Talle", kind: "RING_SIZE", values: [
        { id: size14, label: "14", colorHex: null, swatchImageId: null }, { id: size16, label: "16", colorHex: null, swatchImageId: null }] },
      { id: randomUUID(), name: "Piedra", kind: "COLOR", values: [color(green, "Verde", "#1f6b4a"), color(blue, "Azul", "#24408e")] },
    ],
    variants: Object.entries(combinations).map(([key, overrides]) => ({
      id: randomUUID(), valueIds: values[key], sku: null, priceMinor: "100000", compareAtPriceMinor: null,
      availability: "STOCK", isActive: true, imageIds: [], expectedStock: 0, stock: 0, ...overrides,
    })),
    ...extra,
  };
}

async function totalUnits(productId: string) {
  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { variants: true } });
  return { unassigned: product.stockOnHand, variants: product.variants.reduce((sum, item) => sum + item.stockOnHand, 0), hasVariants: product.hasVariants };
}

function request(items: { productId: string; variantId?: string; quantity: number; [key: string]: unknown }[]) {
  return createOrderRequest({
    customerName: "Cliente Prueba", customerPhone: "59899111222", customerAddress: "18 de Julio 1234", idempotencyKey: randomUUID(), items,
  });
}

const orderOf = (publicNumber: string) => prisma.order.findUniqueOrThrow({ where: { publicNumber }, include: { items: true } });

describe("variantes: configuración y stock", () => {
  it("distribuye el stock existente sin duplicar unidades y deja el resto sin asignar", async () => {
    const product = await newProduct("Distribuir", 10);
    const config = ringConfig({ "14g": { stock: 4 }, "16b": { stock: 3 } });
    await updateProductWithVariants(product.id, fields("Distribuir"), config, userId);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 3, variants: 7, hasVariants: true });

    // Reenviar el mismo guardado (doble clic, reintento) no vuelve a mover stock.
    await updateProductWithVariants(product.id, fields("Distribuir"), config, userId);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 3, variants: 7, hasVariants: true });

    const movements = await prisma.inventoryMovement.findMany({ where: { productId: product.id, type: "STOCK_TRANSFER" } });
    expect(movements).toHaveLength(4);
    expect(movements.reduce((sum, item) => sum + item.quantityDelta, 0)).toBe(0);
  });

  it("impide asignar más unidades que las existentes y no guarda nada", async () => {
    const product = await newProduct("Exceso", 2);
    await expect(updateProductWithVariants(product.id, { ...fields("Exceso"), name: "Otro" }, ringConfig({ "14g": { stock: 3 } }), userId))
      .rejects.toBeInstanceOf(VariantConfigurationError);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 2, variants: 0, hasVariants: false });
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).name).toBe("Exceso");
  });

  it("detecta que el stock cambió mientras se editaba", async () => {
    const product = await newProduct("Edicion", 0);
    const config = ringConfig({ "14g": { stock: 2 } }, { stockReason: "Ingreso" });
    await updateProductWithVariants(product.id, fields("Edicion"), config, userId);
    await adjustInventory({ productId: product.id, variantId: config.variants[0].id, quantityDelta: -1, reason: "Rotura", idempotencyKey: randomUUID() }, userId);
    const stale = { ...config, saveKey: randomUUID(), variants: [{ ...config.variants[0], expectedStock: 2, stock: 5 }] };
    await expect(updateProductWithVariants(product.id, fields("Edicion"), stale, userId)).rejects.toThrow(/cambió mientras editabas/);
    expect((await totalUnits(product.id)).variants).toBe(1);
  });

  it("al desactivar variantes devuelve todas las unidades al producto y permite reactivarlas", async () => {
    const product = await newProduct("Volver", 6);
    const config = ringConfig({ "14g": { stock: 4 } });
    await updateProductWithVariants(product.id, fields("Volver"), config, userId);
    await updateProductWithVariants(product.id, fields("Volver"), { ...config, enabled: false, saveKey: randomUUID() }, userId);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 6, variants: 0, hasVariants: false });
    const again = { ...config, saveKey: randomUUID(), variants: config.variants.map((item) => ({ ...item, stock: 0 })) };
    await updateProductWithVariants(product.id, fields("Volver"), again, userId);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 6, variants: 0, hasVariants: true });
  });

  it("archiva combinaciones con historial, devuelve su stock y elimina las que nunca se usaron", async () => {
    const product = await newProduct("Archivar", 5);
    const config = ringConfig({ "14g": { stock: 5, sku: "ARCH-1" }, "16g": {}, "16b": {} });
    await updateProductWithVariants(product.id, fields("Archivar"), config, userId);
    const [used, unused, kept] = config.variants;
    await updateProductWithVariants(product.id, fields("Archivar"), { ...config, saveKey: randomUUID(), variants: [{ ...kept, sku: "ARCH-1" }] }, userId);
    expect(await prisma.productVariant.findUnique({ where: { id: used.id } })).toMatchObject({ isActive: false, sku: null, stockOnHand: 0 });
    expect(await prisma.productVariant.findUnique({ where: { id: unused.id } })).toBeNull();
    expect(await totalUnits(product.id)).toMatchObject({ unassigned: 5 });
  });

  it("rechaza combinaciones repetidas en la validación y en la base", async () => {
    const product = await newProduct("Repetida", 0);
    const config = ringConfig({ "14g": {}, "14b": {} });
    const repeated = { ...config, variants: [config.variants[0], { ...config.variants[0], id: randomUUID() }] };
    await expect(updateProductWithVariants(product.id, fields("Repetida"), repeated, userId)).rejects.toThrow(/combinaciones repetidas/);
    await updateProductWithVariants(product.id, fields("Repetida"), config, userId);
    const variant = await prisma.productVariant.findUniqueOrThrow({ where: { id: config.variants[0].id } });
    await expect(prisma.productVariant.create({
      data: { productId: product.id, combinationKey: variant.combinationKey, title: "Duplicada", priceMinor: 1n },
    })).rejects.toMatchObject({ code: "P2002" });
  });

  it("no deja asociar a una variante valores ni fotos de otro producto", async () => {
    const [one, two] = [await newProduct("Uno", 0), await newProduct("Dos", 0)];
    const [first, second] = [ringConfig({ "14g": {} }), ringConfig({ "14g": {} })];
    await updateProductWithVariants(one.id, fields("Uno"), first, userId);
    await updateProductWithVariants(two.id, fields("Dos"), second, userId);
    await prisma.productVariantValue.deleteMany({ where: { variantId: first.variants[0].id } });
    await expect(prisma.productVariantValue.create({
      data: { variantId: first.variants[0].id, optionId: second.options[0].id, valueId: second.variants[0].valueIds[0], productId: one.id },
    })).rejects.toBeDefined();
    const image = await prisma.productImage.create({
      data: { productId: two.id, cloudinaryPublicId: `x-${suffix}`, secureUrl: "https://res.cloudinary.com/d/x.webp", altText: "x", width: 1, height: 1, format: "webp", sortOrder: 0 },
    });
    await expect(prisma.productVariantImage.create({
      data: { variantId: first.variants[0].id, imageId: image.id, productId: one.id },
    })).rejects.toBeDefined();
  });

  it("exige elegir la variante al ajustar inventario", async () => {
    const product = await newProduct("Ajuste", 0);
    await updateProductWithVariants(product.id, fields("Ajuste"), ringConfig({ "14g": {} }), userId);
    await expect(adjustInventory({ productId: product.id, quantityDelta: 2, reason: "Ingreso", idempotencyKey: randomUUID() }, userId))
      .rejects.toBeInstanceOf(VariantRequiredError);
  });
});

describe("variantes: pedidos", () => {
  it("usa el precio de la variante en PostgreSQL, ignora el del cliente y guarda las características", async () => {
    const product = await newProduct("Precio", 5);
    const config = ringConfig({ "14g": { stock: 2, priceMinor: "150000", sku: `P-${suffix}` }, "16b": { stock: 3, priceMinor: "170000" } });
    await updateProductWithVariants(product.id, fields("Precio"), config, userId);
    const [green, blue] = config.variants;
    const continuation = await request([
      { productId: product.id, variantId: green.id, quantity: 1, priceMinor: "1", unitPriceMinor: "1" },
      { productId: product.id, variantId: blue.id, quantity: 2 },
    ]);
    expect(continuation.subtotalMinor).toBe("490000");
    expect(continuation.message).toContain("• Precio\n  Talle: 14\n  Piedra: Verde\n  Cantidad: 1");
    const order = await orderOf(continuation.publicNumber);
    const line = order.items.find((item) => item.variantId === green.id);
    expect(line).toMatchObject({ unitPriceMinor: 150000n, skuSnapshot: `P-${suffix}`.toUpperCase() });
    expect(line?.optionsSnapshot).toEqual([{ name: "Talle", value: "14" }, { name: "Piedra", value: "Verde" }]);

    // El pedido histórico no cambia aunque después cambie el catálogo.
    const renamed = { ...config, saveKey: randomUUID(), variants: [{ ...blue, expectedStock: 3, stock: 3, priceMinor: "999000" }] };
    await updateProductWithVariants(product.id, fields("Precio"), renamed, userId);
    const after = await orderOf(continuation.publicNumber);
    expect(after.items.map((item) => [item.unitPriceMinor, item.optionsSnapshot])).toEqual(order.items.map((item) => [item.unitPriceMinor, item.optionsSnapshot]));
  });

  it("bloquea selección incompleta, variante ajena, inactiva, agotada o a consultar", async () => {
    const product = await newProduct("Bloqueos", 3);
    const config = ringConfig({ "14g": { stock: 3 }, "14b": { isActive: false }, "16g": {}, "16b": { availability: "ON_REQUEST" } });
    await updateProductWithVariants(product.id, fields("Bloqueos"), config, userId);
    const simple = await newProduct("Simple bloqueo", 1);
    const [available, inactive, soldOut, onRequest] = config.variants;
    const code = (promise: Promise<unknown>, expected: string) => expect(promise).rejects.toMatchObject({ code: expected });
    await code(request([{ productId: product.id, quantity: 1 }]), "VARIANT_REQUIRED");
    await code(request([{ productId: simple.id, variantId: available.id, quantity: 1 }]), "PRODUCT_UNAVAILABLE");
    await code(request([{ productId: product.id, variantId: inactive.id, quantity: 1 }]), "PRODUCT_UNAVAILABLE");
    await code(request([{ productId: product.id, variantId: soldOut.id, quantity: 1 }]), "INSUFFICIENT_STOCK");
    await code(request([{ productId: product.id, variantId: onRequest.id, quantity: 1 }]), "PRODUCT_UNAVAILABLE");
    await code(request([{ productId: product.id, variantId: available.id, quantity: 4 }]), "INSUFFICIENT_STOCK");
  });

  it("no sobrevende la última unidad con dos confirmaciones simultáneas", async () => {
    const product = await newProduct("Ultima", 1);
    const config = ringConfig({ "14g": { stock: 1 } });
    await updateProductWithVariants(product.id, fields("Ultima"), config, userId);
    const item = { productId: product.id, variantId: config.variants[0].id, quantity: 1 };
    const [a, b] = [await request([item]), await request([item])];
    const [orderA, orderB] = [await orderOf(a.publicNumber), await orderOf(b.publicNumber)];
    const results = await Promise.allSettled([confirmOrder(orderA.id, userId), confirmOrder(orderB.id, userId)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find((result) => result.status === "rejected")).toMatchObject({ reason: expect.any(OrderStockError) });
    expect((await totalUnits(product.id)).variants).toBe(0);
  });

  it("descuenta sólo la variante confirmada y la cancelación la repone una vez", async () => {
    const product = await newProduct("Reponer", 4);
    const config = ringConfig({ "14g": { stock: 2 }, "16b": { stock: 2 } });
    await updateProductWithVariants(product.id, fields("Reponer"), config, userId);
    const { publicNumber } = await request(config.variants.map((variant) => ({ productId: product.id, variantId: variant.id, quantity: 1 })));
    const { id } = await orderOf(publicNumber);
    await Promise.all([confirmOrder(id, userId), confirmOrder(id, userId)]);
    expect((await totalUnits(product.id)).variants).toBe(2);

    // La combinación vendida se elimina: sus unidades vuelven al saldo sin asignar.
    const remaining = { ...config, saveKey: randomUUID(), variants: [{ ...config.variants[1], expectedStock: 1, stock: 1 }] };
    await updateProductWithVariants(product.id, fields("Reponer"), remaining, userId);
    expect(await totalUnits(product.id)).toMatchObject({ unassigned: 1, variants: 1 });
    await Promise.all([cancelOrder(id, userId), cancelOrder(id, userId)]);
    expect(await totalUnits(product.id)).toMatchObject({ unassigned: 2, variants: 2 });
  });

  it("no adivina la combinación de un pedido anterior a las variantes", async () => {
    const product = await newProduct("Legado", 2);
    const { publicNumber } = await request([{ productId: product.id, quantity: 1 }]);
    const { id } = await orderOf(publicNumber);
    await updateProductWithVariants(product.id, fields("Legado"), ringConfig({ "14g": { stock: 2 } }), userId);
    await expect(confirmOrder(id, userId)).rejects.toBeInstanceOf(OrderVariantError);
    await cancelOrder(id, userId);
    expect(await totalUnits(product.id)).toEqual({ unassigned: 0, variants: 2, hasVariants: true });
  });
});

describe("variantes: catálogo público y guía", () => {
  it("publica el menor precio activo y nunca la cantidad exacta", async () => {
    const product = await newProduct("Publico", 7);
    const config = ringConfig({ "14g": { stock: 7, priceMinor: "150000" }, "14b": { priceMinor: "120000" }, "16b": { priceMinor: "50000", isActive: false } });
    await updateProductWithVariants(product.id, fields("Publico"), config, userId);
    const shown = await getPublicProductBySlug(fields("Publico").slug);
    expect(shown).toMatchObject({ priceMinor: "120000", priceVaries: true, availability: "available" });
    expect(shown?.variants.map((variant) => variant.status)).toEqual(["available", "out-of-stock"]);
    expect(JSON.stringify(shown)).not.toMatch(/stockOnHand/);
  });

  it("sólo publica equivalencias cuando hay un sistema confirmado y medidas coherentes", async () => {
    const rows = [
      { sizeLabel: "A", diameterHundredths: 1655, circumferenceHundredths: 5200 },
      { sizeLabel: "B", diameterHundredths: 1719, circumferenceHundredths: 5400 },
    ];
    await updateSizeGuide({ systemName: "", notes: "", isPublished: false, rows }, userId);
    expect(await getPublishedSizeGuide()).toBeNull();
    await expect(updateSizeGuide({ systemName: "", notes: "", isPublished: true, rows }, userId)).rejects.toThrow(/sistema de talles/);
    await expect(updateSizeGuide({ systemName: "X", notes: "", isPublished: false, rows: [{ ...rows[0], circumferenceHundredths: 6000 }] }, userId))
      .rejects.toThrow(/no es consistente/);
    await updateSizeGuide({ systemName: "Sistema de prueba", notes: "", isPublished: true, rows }, userId);
    expect(await getPublishedSizeGuide()).toMatchObject({ systemName: "Sistema de prueba", rows });
  });
});
