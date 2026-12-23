import type { Material, ProductImage, ProductOptionKind, SelectedOption } from "@/modules/catalog";

export type AdminProductImage = ProductImage & { id: string };

export type AdminProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export type OrderStatus = "AWAITING_CONTACT" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export type AdminOption = {
  id: string;
  name: string;
  kind: ProductOptionKind;
  values: { id: string; label: string; colorHex: string | null; swatchImageId: string | null }[];
};

export type AdminVariant = {
  id: string;
  title: string;
  valueIds: string[];
  sku: string | null;
  priceMinor: string;
  compareAtPriceMinor: string | null;
  availability: "STOCK" | "ON_REQUEST";
  isActive: boolean;
  stockOnHand: number;
  imageIds: string[];
};

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  material: Material;
  priceMinor: string;
  compareAtPriceMinor: string | null;
  /** Producto simple: stock vendible. Con variantes: unidades sin asignar. */
  stockOnHand: number;
  /** Unidades totales del producto, sumando variantes. */
  totalStock: number;
  hasVariants: boolean;
  options: AdminOption[];
  variants: AdminVariant[];
  collectionId: string | null;
  inquiryEnabled: boolean;
  inquiryMessage: string;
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

export type AdminCollection = AdminCategory;

export type AdminOrderItem = {
  id: string;
  productId: string;
  sku: string;
  options: SelectedOption[];
  nameSnapshot: string;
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
  productName: string;
  variantTitle: string | null;
  type: "OPENING_BALANCE" | "MANUAL_ADJUSTMENT" | "ORDER_CONFIRMATION" | "ORDER_CANCELLATION" | "STOCK_TRANSFER";
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  occurredAt: string;
};
