import "server-only";

import { z } from "zod";

import { cloudinaryDeliveryUrl } from "@/integrations/cloudinary/delivery";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  materialLabels,
  priceRange,
  type Availability,
  type Category,
  type Collection,
  type Product,
  type RingSizeRow,
} from "@/modules/catalog";

type PublicStoreSettings = { whatsappPhone: string | null; announcement: { text: string; href?: string } | null };
type PublicSizeGuide = { systemName: string; notes?: string; rows: RingSizeRow[] };

const publicCatalogFilterSchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(120).optional(),
  material: z.array(z.enum(["SILVER_925", "SILVER_950", "GOLD", "SILVER_GOLD", "STONES"])).optional(),
  collection: z.string().trim().max(120).optional(),
  availableOnly: z.boolean().optional().default(false),
  sort: z.enum(["featured", "newest"]).optional().default("featured"),
  featuredOnly: z.boolean().optional().default(false),
  take: z.number().int().min(1).max(100).optional(),
});

type PublicCatalogFilters = z.input<typeof publicCatalogFilterSchema>;

const productInclude = {
  category: true,
  collection: true,
  images: { orderBy: { sortOrder: "asc" as const } },
  options: {
    orderBy: { sortOrder: "asc" as const },
    include: { values: { orderBy: { sortOrder: "asc" as const }, include: { swatchImage: { select: { secureUrl: true } } } } },
  },
  variants: {
    where: { isActive: true, archivedAt: null },
    orderBy: { sortOrder: "asc" as const },
    include: { values: true, images: { select: { imageId: true } } },
  },
} satisfies Prisma.ProductInclude;
type PublicProductRecord = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function mapVariants(product: PublicProductRecord): Pick<Product, "options" | "variants"> {
  if (!product.hasVariants) return { options: [], variants: [] };
  const options = product.options.map((option) => ({
    id: option.id,
    name: option.name,
    kind: option.kind,
    values: option.values.map((value) => ({
      id: value.id,
      label: value.label,
      colorHex: value.colorHex ?? undefined,
      swatchSrc: value.swatchImage ? cloudinaryDeliveryUrl(value.swatchImage.secureUrl, 120) : undefined,
    })),
  }));
  const variants = product.variants.map((variant) => {
    const valueByOption = new Map(variant.values.map((value) => [value.optionId, value.valueId]));
    return {
      id: variant.id,
      valueIds: options.map((option) => valueByOption.get(option.id) ?? ""),
      priceMinor: variant.priceMinor.toString(),
      compareAtPriceMinor: variant.compareAtPriceMinor?.toString(),
      status: variant.availability === "ON_REQUEST" ? "on-request" as const : availabilityFromStock(variant.stockOnHand),
      imageIds: variant.images.map((image) => image.imageId),
    };
  });
  return { options, variants };
}

/** La cantidad exacta nunca se publica (RF-03). */
function availabilityFromStock(stockOnHand: number): Availability {
  return stockOnHand > 0 ? "available" : "out-of-stock";
}

function productAvailability(product: PublicProductRecord, variants: Product["variants"]): Availability {
  if (!product.hasVariants) return availabilityFromStock(product.stockOnHand);
  if (variants.some((variant) => variant.status === "available")) return "available";
  return variants.some((variant) => variant.status === "on-request") ? "on-request" : "out-of-stock";
}

function mapProduct(product: PublicProductRecord): Product {
  const { options, variants } = mapVariants(product);
  const range = priceRange(variants);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    categorySlug: product.category.slug,
    material: materialLabels[product.material as keyof typeof materialLabels],
    priceMinor: range?.fromMinor ?? product.priceMinor.toString(),
    compareAtPriceMinor: range ? range.compareAtMinor : product.compareAtPriceMinor?.toString(),
    priceVaries: range?.varies ?? false,
    currency: "UYU",
    availability: productAvailability(product, variants),
    hasVariants: product.hasVariants,
    options,
    variants,
    inquiryEnabled: product.inquiryEnabled,
    inquiryMessage: product.inquiryMessage ?? undefined,
    collection: product.collection?.isActive ? { slug: product.collection.slug, name: product.collection.name } : undefined,
    createdAt: product.createdAt.toISOString(),
    images: product.images.map((image) => ({
      id: image.id,
      src: cloudinaryDeliveryUrl(image.secureUrl, 1200),
      alt: image.altText,
    })),
    featured: product.isFeatured,
    isNew: product.createdAt >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    updatedAt: product.updatedAt.toISOString(),
  };
}

async function listPublicCategories(): Promise<Category[]> {
  const categories = await getPrisma().category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      // Portada: primera foto del producto activo más relevante de la categoría.
      products: {
        where: { status: "ACTIVE", images: { some: {} } },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 1,
        select: { images: { orderBy: { sortOrder: "asc" }, take: 1, select: { secureUrl: true } } },
      },
    },
  });
  return categories.map((category) => {
    const cover = category.products[0]?.images[0];
    return {
      slug: category.slug,
      name: category.name,
      description: category.description ?? "",
      image: cover ? cloudinaryDeliveryUrl(cover.secureUrl, 800) : undefined,
    };
  });
}

async function getPublicCategoryBySlug(slug: string): Promise<Category | null> {
  const category = await getPrisma().category.findFirst({ where: { slug, isActive: true } });
  return category
    ? { slug: category.slug, name: category.name, description: category.description ?? "" }
    : null;
}

/** Un producto con variantes necesita al menos una combinación publicada para mostrarse. */
const sellable = {
  NOT: { hasVariants: true, variants: { none: { isActive: true, archivedAt: null } } },
} satisfies Prisma.ProductWhereInput;

async function listPublicProducts(input: PublicCatalogFilters = {}): Promise<Product[]> {
  const filters = publicCatalogFilterSchema.parse(input);
  const where = {
    status: "ACTIVE" as const,
    category: { isActive: true, ...(filters.category ? { slug: filters.category } : {}) },
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" as const } },
            { description: { contains: filters.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filters.material?.length ? { material: { in: filters.material } } : {}),
    ...(filters.collection ? { collection: { slug: filters.collection, isActive: true } } : {}),
    ...(filters.availableOnly
      ? {
          AND: {
            OR: [
              { hasVariants: false, stockOnHand: { gt: 0 } },
              { hasVariants: true, variants: { some: { isActive: true, archivedAt: null, availability: "STOCK" as const, stockOnHand: { gt: 0 } } } },
            ],
          },
        }
      : {}),
    ...(filters.featuredOnly ? { isFeatured: true } : {}),
  };
  const orderBy =
    filters.sort === "newest"
      ? [{ createdAt: "desc" as const }]
      : [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];
  const products = await getPrisma().product.findMany({ where: { ...where, ...sellable }, include: productInclude, orderBy, take: filters.take });
  return products.map(mapProduct);
}

const coverSelection = {
  where: { status: "ACTIVE" as const, category: { isActive: true }, images: { some: {} } },
  orderBy: [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }],
  take: 1,
  select: { images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { secureUrl: true } } },
};

/** Colecciones activas que tienen al menos un producto publicado. */
async function listPublicCollections(): Promise<Collection[]> {
  const collections = await getPrisma().collection.findMany({
    where: { isActive: true, products: { some: { status: "ACTIVE", category: { isActive: true } } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { products: coverSelection },
  });
  return collections.map((collection) => {
    const cover = collection.products[0]?.images[0];
    return {
      slug: collection.slug,
      name: collection.name,
      description: collection.description ?? "",
      image: cover ? cloudinaryDeliveryUrl(cover.secureUrl, 1200) : undefined,
    };
  });
}

/** Configuración visible en la tienda. Sin configurar no se ofrece ningún enlace a WhatsApp. */
async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  const settings = await getPrisma().storeSettings.findUnique({ where: { id: 1 } });
  return {
    whatsappPhone: settings?.whatsappPhone ?? null,
    announcement: settings?.announcementEnabled && settings.announcementText
      ? { text: settings.announcementText, href: settings.announcementHref ?? undefined }
      : null,
  };
}

/** `null` mientras la joyería no confirme y publique su sistema de talles. */
async function getPublishedSizeGuide(): Promise<PublicSizeGuide | null> {
  const [settings, rows] = await Promise.all([
    getPrisma().sizeGuideSettings.findUnique({ where: { id: 1 } }),
    getPrisma().ringSizeEquivalence.findMany({ orderBy: { circumferenceHundredths: "asc" } }),
  ]);
  if (!settings?.isPublished || !settings.systemName || rows.length < 2) return null;
  return {
    systemName: settings.systemName,
    notes: settings.notes ?? undefined,
    rows: rows.map(({ sizeLabel, diameterHundredths, circumferenceHundredths }) => ({ sizeLabel, diameterHundredths, circumferenceHundredths })),
  };
}

async function getPublicProductBySlug(slug: string): Promise<Product | null> {
  const product = await getPrisma().product.findFirst({
    where: { slug, status: "ACTIVE", category: { isActive: true }, ...sellable },
    include: productInclude,
  });
  return product ? mapProduct(product) : null;
}

export {
  getPublicStoreSettings,
  getPublishedSizeGuide,
  listPublicCollections,
  getPublicCategoryBySlug,
  getPublicProductBySlug,
  listPublicCategories,
  listPublicProducts,
  publicCatalogFilterSchema,
  type PublicCatalogFilters,
  type PublicSizeGuide,
  type PublicStoreSettings,
};
