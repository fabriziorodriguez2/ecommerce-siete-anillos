import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { buildAdminContactUrl } from "@/integrations/whatsapp/message";
import { getPrisma } from "@/lib/db/prisma";
import type { AdminCategory, AdminOrder, AdminProduct, InventoryMovement } from "@/modules/admin/types";
import { requireAdmin } from "@/modules/auth/server";
import { materialLabels } from "@/modules/catalog";

function mapAdminProduct(product: {
  id: string; slug: string; sku: string; name: string; material: keyof typeof materialLabels;
  category: { slug: string }; priceMinor: bigint; stockOnHand: number;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED"; isFeatured: boolean; description: string;
  images: { id: string; secureUrl: string; altText: string }[]; updatedAt: Date;
}): AdminProduct {
  return {
    id: product.id, slug: product.slug, sku: product.sku, name: product.name,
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
    include: { category: true, images: { orderBy: { sortOrder: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });
  return products.map(mapAdminProduct);
}

async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  await requireAdmin();
  const product = await getPrisma().product.findUnique({
    where: { id }, include: { category: true, images: { orderBy: { sortOrder: "asc" } } },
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
    items: order.items.map((item) => ({ productId: item.productId, nameSnapshot: item.nameSnapshot,
      skuSnapshot: item.skuSnapshot, unitPriceMinor: item.unitPriceMinor.toString(), quantity: item.quantity })),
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
  const movements = await getPrisma().inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return movements.map((movement) => ({ id: movement.id, productId: movement.productId, type: movement.type,
    quantityDelta: movement.quantityDelta, balanceAfter: movement.balanceAfter,
    reason: movement.reason ?? "Movimiento automático", occurredAt: movement.createdAt.toISOString() }));
}

async function getStoreSettings() {
  await requireAdmin();
  return getPrisma().storeSettings.findUnique({ where: { id: 1 } });
}

export { getAdminOrder, getAdminProduct, getStoreSettings, listAdminCategories, listAdminOrders,
  listAdminProducts, listInventoryMovements };
