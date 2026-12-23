export type Material = "Plata 925" | "Plata 950" | "Oro" | "Plata y oro" | "Piedras";
export type MaterialCode = "SILVER_925" | "SILVER_950" | "GOLD" | "SILVER_GOLD" | "STONES";

export type ProductImage = {
  id?: string;
  src: string;
  alt: string;
};

export type ProductOptionKind = "RING_SIZE" | "LENGTH" | "COLOR" | "CUSTOM";
export type Availability = "available" | "out-of-stock" | "on-request";

export type ProductOptionValue = {
  id: string;
  label: string;
  colorHex?: string;
  /** Textura opcional para el selector de color. */
  swatchSrc?: string;
};

export type ProductOption = {
  id: string;
  name: string;
  kind: ProductOptionKind;
  values: ProductOptionValue[];
};

export type ProductVariant = {
  id: string;
  /** Un valor por característica, en el mismo orden que `Product.options`. */
  valueIds: string[];
  priceMinor: string;
  compareAtPriceMinor?: string;
  status: Availability;
  imageIds: string[];
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  categorySlug: string;
  material: Material;
  /** Precio de venta; con variantes, el menor precio publicado. */
  priceMinor: string;
  compareAtPriceMinor?: string;
  /** Hay combinaciones publicadas con distinto precio: se muestra "Desde". */
  priceVaries: boolean;
  currency: "UYU";
  availability: Availability;
  images: ProductImage[];
  hasVariants: boolean;
  options: ProductOption[];
  variants: ProductVariant[];
  inquiryEnabled: boolean;
  inquiryMessage?: string;
  featured: boolean;
  isNew: boolean;
  createdAt: string;
  collection?: { slug: string; name: string };
  updatedAt?: string;
};

export type Category = {
  slug: string;
  name: string;
  description: string;
  image?: string;
};

export type Collection = Category;
