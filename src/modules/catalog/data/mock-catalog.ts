import type { Category, Collection, Material, Product } from "@/modules/catalog/types";

const productImages = {
  ring: {
    src: "/images/demo/ring-smoky-stone.png",
    alt: "Anillo demostrativo de plata con piedra color humo sobre piedra marfil",
  },
  necklace: {
    src: "/images/demo/necklace-organic.png",
    alt: "Collar demostrativo de plata con detalle champagne sobre lino marfil",
  },
  bracelet: {
    src: "/images/demo/bracelet-links.png",
    alt: "Pulsera demostrativa de eslabones plateados sobre superficie cálida",
  },
} as const;

export const materials: Material[] = ["Plata 925", "Plata 950", "Oro", "Plata y oro", "Piedras"];

export const categories: Category[] = [
  {
    slug: "anillos",
    name: "Anillos",
    description: "Piezas demostrativas para explorar la categoría de anillos.",
    image: productImages.ring.src,
  },
  {
    slug: "collares",
    name: "Collares",
    description: "Piezas demostrativas para explorar la categoría de collares.",
    image: productImages.necklace.src,
  },
  {
    slug: "pulseras",
    name: "Pulseras",
    description: "Piezas demostrativas para explorar la categoría de pulseras.",
    image: productImages.bracelet.src,
  },
];

export const collections: Collection[] = [
  {
    slug: "formas-organicas",
    name: "Demo · Formas orgánicas",
    description: "Una composición editorial de muestra inspirada en líneas suaves.",
    image: productImages.necklace.src,
  },
  {
    slug: "contrastes-calidos",
    name: "Demo · Contrastes cálidos",
    description: "Plata y acentos champagne en una colección exclusivamente demostrativa.",
    image: productImages.bracelet.src,
  },
];

export const products: Product[] = [
  {
    id: "demo-ring-01",
    slug: "demo-anillo-piedra-humo",
    name: "Demo · Anillo piedra humo",
    description:
      "Pieza ficticia creada para demostrar el diseño del catálogo. No representa un producto disponible de Siete Anillos.",
    categorySlug: "anillos",
    material: "Plata 925",
    priceMinor: "289000",
    currency: "UYU",
    availability: "available",
    images: [productImages.ring, productImages.bracelet, productImages.necklace],
    featured: true,
    isNew: true,
    collection: "formas-organicas",
    demonstration: true,
  },
  {
    id: "demo-ring-02",
    slug: "demo-anillo-linea-suave",
    name: "Demo · Anillo línea suave",
    description:
      "Ejemplo visual ficticio para validar tarjetas, precios y disponibilidad. No integra el catálogo real.",
    categorySlug: "anillos",
    material: "Plata 950",
    priceMinor: "245000",
    currency: "UYU",
    availability: "available",
    images: [productImages.ring, productImages.necklace, productImages.bracelet],
    featured: false,
    isNew: true,
    collection: "formas-organicas",
    demonstration: true,
  },
  {
    id: "demo-ring-03",
    slug: "demo-anillo-contraste",
    name: "Demo · Anillo contraste",
    description: "Pieza de demostración sin correspondencia con inventario o producto real.",
    categorySlug: "anillos",
    material: "Plata y oro",
    priceMinor: "329000",
    currency: "UYU",
    availability: "out-of-stock",
    images: [productImages.ring, productImages.bracelet],
    featured: true,
    isNew: false,
    collection: "contrastes-calidos",
    demonstration: true,
  },
  {
    id: "demo-necklace-01",
    slug: "demo-collar-circulo-organico",
    name: "Demo · Collar círculo orgánico",
    description:
      "Collar ficticio usado para demostrar la experiencia de detalle. No representa una pieza real en venta.",
    categorySlug: "collares",
    material: "Plata y oro",
    priceMinor: "359000",
    currency: "UYU",
    availability: "available",
    images: [productImages.necklace, productImages.ring, productImages.bracelet],
    featured: true,
    isNew: true,
    collection: "formas-organicas",
    demonstration: true,
  },
  {
    id: "demo-necklace-02",
    slug: "demo-collar-luz",
    name: "Demo · Collar luz",
    description: "Ejemplo editorial de collar para validar filtros y composición responsive.",
    categorySlug: "collares",
    material: "Plata 925",
    priceMinor: "275000",
    currency: "UYU",
    availability: "available",
    images: [productImages.necklace, productImages.bracelet],
    featured: false,
    isNew: false,
    collection: "formas-organicas",
    demonstration: true,
  },
  {
    id: "demo-necklace-03",
    slug: "demo-collar-piedra",
    name: "Demo · Collar piedra",
    description: "Producto ficticio para representar materiales con piedras dentro del sistema visual.",
    categorySlug: "collares",
    material: "Piedras",
    priceMinor: "410000",
    currency: "UYU",
    availability: "available",
    images: [productImages.necklace, productImages.ring],
    featured: true,
    isNew: false,
    collection: "contrastes-calidos",
    demonstration: true,
  },
  {
    id: "demo-bracelet-01",
    slug: "demo-pulsera-eslabones",
    name: "Demo · Pulsera eslabones",
    description:
      "Pulsera ficticia de demostración. La fotografía generada no corresponde a inventario de la marca.",
    categorySlug: "pulseras",
    material: "Plata 950",
    priceMinor: "438000",
    currency: "UYU",
    availability: "available",
    images: [productImages.bracelet, productImages.necklace, productImages.ring],
    featured: true,
    isNew: true,
    collection: "contrastes-calidos",
    demonstration: true,
  },
  {
    id: "demo-bracelet-02",
    slug: "demo-pulsera-textura",
    name: "Demo · Pulsera textura",
    description: "Ejemplo ficticio para el estado sin disponibilidad y la categoría pulseras.",
    categorySlug: "pulseras",
    material: "Plata 925",
    priceMinor: "315000",
    currency: "UYU",
    availability: "out-of-stock",
    images: [productImages.bracelet, productImages.ring],
    featured: false,
    isNew: false,
    collection: "contrastes-calidos",
    demonstration: true,
  },
];

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getProductById(id: string) {
  return products.find((product) => product.id === id);
}

export function getCategoryBySlug(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getProductsByCategory(slug: string) {
  return products.filter((product) => product.categorySlug === slug);
}
