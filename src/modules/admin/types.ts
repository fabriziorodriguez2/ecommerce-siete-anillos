import type { Material, ProductImage } from "@/modules/catalog";

export type AdminProductImage = ProductImage & { id: string };

export type AdminProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export type OrderStatus = "AWAITING_CONTACT" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export type AdminProduct = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  categorySlug: string;
  material: Material;
  priceMinor: string;
  stockOnHand: number;
  status: AdminProductStatus;
  featured: boolean;
  description: string;
  images: AdminProductImage[];
  updatedAt: string;
};

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  productCount: number;
  isActive: boolean;
  sortOrder: number;
};

export type AdminOrderItem = {
  productId: string;
  nameSnapshot: string;
  skuSnapshot: string;
  unitPriceMinor: string;
  quantity: number;
};

export type AdminOrderEvent = {
  id: string;
  label: string;
  detail: string;
  occurredAt: string;
};

export type AdminOrder = {
  id: string;
  publicNumber: string;
  customerName: string | null;
  customerPhone: string | null;
  customerAddress: string | null;
  whatsappContactUrl: string | null;
  contactLabel: string;
  status: OrderStatus;
  createdAt: string;
  subtotalMinor: string;
  items: AdminOrderItem[];
  events: AdminOrderEvent[];
};

export type InventoryMovement = {
  id: string;
  productId: string;
  type: "OPENING_BALANCE" | "MANUAL_ADJUSTMENT" | "ORDER_CONFIRMATION" | "ORDER_CANCELLATION";
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  occurredAt: string;
};
