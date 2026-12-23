import type { Product } from "@/modules/catalog";

/** Datos exclusivos de pruebas unitarias; la aplicación siempre lee PostgreSQL. */
function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "anillo-simple",
    name: "Anillo simple",
    description: "Anillo de prueba.",
    categorySlug: "anillos",
    material: "Plata 925",
    priceMinor: "135000",
    priceVaries: false,
    currency: "UYU",
    availability: "available",
    images: [{ id: "img-general", src: "/general.webp", alt: "General" }],
    hasVariants: false,
    options: [],
    variants: [],
    inquiryEnabled: true,
    featured: false,
    isNew: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

/** Talle 14/16/18 × piedra verde/azul. No existe 18·Azul, 16·Verde está agotado y 18·Verde es a consultar. */
function makeRing(): Product {
  return makeProduct({
    id: "22222222-2222-4222-8222-222222222222",
    slug: "anillo-aurora",
    name: "Anillo Aurora",
    hasVariants: true,
    priceMinor: "150000",
    priceVaries: true,
    images: [
      { id: "img-verde", src: "/verde.webp", alt: "Anillo Aurora verde" },
      { id: "img-azul", src: "/azul.webp", alt: "Anillo Aurora azul" },
      { id: "img-general", src: "/general.webp", alt: "Anillo Aurora" },
    ],
    options: [
      { id: "size", name: "Talle", kind: "RING_SIZE", values: [{ id: "s14", label: "14" }, { id: "s16", label: "16" }, { id: "s18", label: "18" }] },
      { id: "stone", name: "Piedra", kind: "COLOR", values: [
        { id: "green", label: "Verde esmeralda", colorHex: "#1f6b4a" },
        { id: "blue", label: "Azul", colorHex: "#24408e" },
      ] },
    ],
    variants: [
      { id: "v14g", valueIds: ["s14", "green"], priceMinor: "150000", status: "available", imageIds: ["img-verde"] },
      { id: "v14b", valueIds: ["s14", "blue"], priceMinor: "170000", status: "available", imageIds: ["img-azul"] },
      { id: "v16g", valueIds: ["s16", "green"], priceMinor: "150000", status: "out-of-stock", imageIds: ["img-verde"] },
      { id: "v16b", valueIds: ["s16", "blue"], priceMinor: "170000", status: "available", imageIds: ["img-azul"] },
      { id: "v18g", valueIds: ["s18", "green"], priceMinor: "150000", status: "on-request", imageIds: ["img-verde"] },
    ],
  });
}

export { makeProduct, makeRing };
