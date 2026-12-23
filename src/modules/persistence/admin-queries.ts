import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { buildAdminContactUrl } from "@/integrations/whatsapp/message";
import { getPrisma } from "@/lib/db/prisma";
import type { AdminCategory, AdminCollection, AdminOrder, AdminProduct, InventoryMovement } from "@/modules/admin/types";
import { requireAdmin } from "@/modules/auth/server";
import { materialLabels } from "@/modules/catalog";
import { parseOptionsSnapshot } from "@/modules/orders/options-snapshot";

const adminProductInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" } },
  options: { orderBy: { sortOrder: "asc" }, include: { values: { orderBy: { sortOrder: "asc" } } } },
  variants: { where: { archivedAt: null }, orderBy: { sortOrder: "asc" }, include: { values: true, images: true } },
} satisfies Prisma.ProductInclude;

function mapAdminProduct(product: Prisma.ProductGetPayload<{ include: typeof adminProductInclude }>): AdminProduct {
  const variants = product.variants.map((variant) => ({
    id: variant.id, title: variant.title,
    valueIds: product.options.map((option) => variant.values.find((value) => value.optionId === option.id)?.valueId ?? ""),
    sku: variant.sku, priceMinor: variant.priceMinor.toString(),
    compareAtPriceMinor: variant.compareAtPriceMinor?.toString() ?? null,
    availability: variant.availability, isActive: variant.isActive, stockOnHand: variant.stockOnHand,
    imageIds: variant.images.map((image) => image.imageId),
  }));
  return {
    hasVariants: product.hasVariants, variants,
    options: product.options.map((option) => ({
      id: option.id, name: option.name, kind: option.kind,
      values: option.values.map(({ id, label, colorHex, swatchImageId }) => ({ id, label, colorHex, swatchImageId })),
    })),
    totalStock: product.stockOnHand + variants.reduce((total, variant) => total + variant.stockOnHand, 0),
    compareAtPriceMinor: product.compareAtPriceMinor?.toString() ?? null,
    collectionId: product.collectionId,
    inquiryEnabled: product.inquiryEnabled, inquiryMessage: product.inquiryMessage ?? "",
    id: product.id, slug: product.slug, name: product.name,
    material: materialLabels[product.material], categorySlug: product.category.slug,
    priceMinor: product.priceMinor.toString(), stockOnHand: product.stockOnHand,
    status: product.status, featured: product.isFeatured, description: product.description,
    images: product.images.map((image) => ({ id: image.id, src: image.secureUrl, alt: image.altText })),
    updatedAt: product.updatedAt.toISOString(),
  };
}

async function listAdminProducts(): Promise<AdminProduct[]> {
  await requireAdmin();
  const products = await getPrisma().product.findMany({
    include: adminProductInclude,
    orderBy: { updatedAt: "desc" },
  });
  return products.map(mapAdminProduct);
}

async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  await requireAdmin();
  const product = await getPrisma().product.findUnique({
    where: { id }, include: adminProductInclude,
  });
  return product ? mapAdminProduct(product) : null;
}

async function listAdminCategories(): Promise<AdminCategory[]> {
  await requireAdmin();
  const categories = await getPrisma().category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return categories.map((category) => ({
    id: category.id, slug: category.slug, name: category.name,
    description: category.description ?? "", productCount: category._count.products,
    isActive: category.isActive, sortOrder: category.sortOrder,
  }));
}

async function listAdminCollections(): Promise<AdminCollection[]> {
  await requireAdmin();
  const collections = await getPrisma().collection.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return collections.map((collection) => ({
    id: collection.id, slug: collection.slug, name: collection.name,
    description: collection.description ?? "", productCount: collection._count.products,
    isActive: collection.isActive, sortOrder: collection.sortOrder,
  }));
}

async function getAdminSizeGuide() {
  await requireAdmin();
  const [settings, rows] = await Promise.all([
    getPrisma().sizeGuideSettings.findUnique({ where: { id: 1 } }),
    getPrisma().ringSizeEquivalence.findMany({ orderBy: { circumferenceHundredths: "asc" } }),
  ]);
  return {
    systemName: settings?.systemName ?? "",
    notes: settings?.notes ?? "",
    isPublished: settings?.isPublished ?? false,
    rows: rows.map(({ sizeLabel, diameterHundredths, circumferenceHundredths }) => ({ sizeLabel, diameterHundredths, circumferenceHundredths })),
  };
}

async function listAdminOrders(): Promise<AdminOrder[]> {
  await requireAdmin();
  const orders = await getPrisma().order.findMany({
    include: { items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return orders.map(mapAdminOrder);
}

const adminOrderInclude = { items: true, statusHistory: { orderBy: { createdAt: "asc" as const } } };
type AdminOrderRecord = Prisma.OrderGetPayload<{ include: typeof adminOrderInclude }>;
const orderStatusLabels = {
  AWAITING_CONTACT: "Solicitud iniciada",
  CONFIRMED: "Pedido confirmado",
  COMPLETED: "Pedido completado",
  CANCELLED: "Pedido cancelado",
} as const;

function mapAdminOrder(order: AdminOrderRecord): AdminOrder {
  return {
    id: order.id,
    publicNumber: order.publicNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    whatsappContactUrl: order.customerName && order.customerPhone
      ? buildAdminContactUrl(order.customerPhone, order.customerName, order.publicNumber)
      : null,
    contactLabel: order.customerName ?? "Contacto no registrado",
    status: order.status, createdAt: order.createdAt.toISOString(), subtotalMinor: order.subtotalMinor.toString(),
    items: order.items.map((item) => ({ id: item.id, productId: item.productId, sku: item.skuSnapshot,
      options: parseOptionsSnapshot(item.optionsSnapshot), nameSnapshot: item.nameSnapshot,
      unitPriceMinor: item.unitPriceMinor.toString(), quantity: item.quantity })),
    events: order.statusHistory.map((event) => ({ id: event.id,
      label: orderStatusLabels[event.toStatus],
      detail: event.reason ?? "Cambio registrado por el sistema administrativo.", occurredAt: event.createdAt.toISOString() })),
  };
}

async function getAdminOrder(id: string): Promise<AdminOrder | null> {
  await requireAdmin();
  const order = await getPrisma().order.findUnique({ where: { id }, include: adminOrderInclude });
  return order ? mapAdminOrder(order) : null;
}

async function listInventoryMovements(): Promise<InventoryMovement[]> {
  await requireAdmin();
  const movements = await getPrisma().inventoryMovement.findMany({
    include: { product: { select: { name: true } }, variant: { select: { title: true } } },
    orderBy: { createdAt: "desc" }, take: 100,
  });
  return movements.map((movement) => ({ id: movement.id, productId: movement.productId,
    productName: movement.product.name, variantTitle: movement.variant?.title ?? null, type: movement.type,
    quantityDelta: movement.quantityDelta, balanceAfter: movement.balanceAfter,
    reason: movement.reason ?? "Movimiento automático", occurredAt: movement.createdAt.toISOString() }));
}

async function getStoreSettings() {
  await requireAdmin();
  return getPrisma().storeSettings.findUnique({ where: { id: 1 } });
}

export { getAdminOrder, getAdminProduct, getAdminSizeGuide, getStoreSettings, listAdminCategories, listAdminCollections, listAdminOrders,
  listAdminProducts, listInventoryMovements };
