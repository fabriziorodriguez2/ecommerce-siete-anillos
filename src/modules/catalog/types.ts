export type Material = "Plata 925" | "Plata 950" | "Oro" | "Plata y oro" | "Piedras";
export type MaterialCode = "SILVER_925" | "SILVER_950" | "GOLD" | "SILVER_GOLD" | "STONES";

export type ProductImage = {
  src: string;
  alt: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  categorySlug: string;
  material: Material;
  priceMinor: string;
  currency: "UYU";
  availability: "available" | "out-of-stock";
  images: ProductImage[];
  featured: boolean;
  isNew: boolean;
  collection?: string;
  demonstration?: boolean;
  updatedAt?: string;
};

export type Category = {
  slug: string;
  name: string;
  description: string;
  image?: string;
};

export type Collection = {
  slug: string;
  name: string;
  description: string;
  image: string;
};
