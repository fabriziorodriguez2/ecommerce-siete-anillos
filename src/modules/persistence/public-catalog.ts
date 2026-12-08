import "server-only";

import { z } from "zod";

import { cloudinaryDeliveryUrl } from "@/integrations/cloudinary/delivery";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { materialLabels, type Category, type Product } from "@/modules/catalog";

const publicCatalogFilterSchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(120).optional(),
  material: z.array(z.enum(["SILVER_925", "SILVER_950", "GOLD", "SILVER_GOLD", "STONES"])).optional(),
  price: z.enum(["under-3000", "3000-4000", "over-4000"]).optional(),
  availableOnly: z.boolean().optional().default(false),
  sort: z.enum(["featured", "newest", "price-asc", "price-desc"]).optional().default("featured"),
  featuredOnly: z.boolean().optional().default(false),
  take: z.number().int().min(1).max(100).optional().default(100),
});

type PublicCatalogFilters = z.input<typeof publicCatalogFilterSchema>;

const productInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" as const } },
};
type PublicProductRecord = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function mapProduct(product: PublicProductRecord): Product {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    categorySlug: product.category.slug,
    material: materialLabels[product.material as keyof typeof materialLabels],
    priceMinor: product.priceMinor.toString(),
    currency: "UYU",
    availability: product.stockOnHand > 0 ? "available" : "out-of-stock",
    images: product.images.map((image) => ({
      src: cloudinaryDeliveryUrl(image.secureUrl, 1200),
      alt: image.altText,
    })),
    featured: product.isFeatured,
    isNew: product.createdAt >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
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
            { sku: { contains: filters.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filters.material?.length ? { material: { in: filters.material } } : {}),
    ...(filters.price === "under-3000"
      ? { priceMinor: { lt: 300000n } }
      : filters.price === "3000-4000"
        ? { priceMinor: { gte: 300000n, lte: 400000n } }
        : filters.price === "over-4000"
          ? { priceMinor: { gt: 400000n } }
          : {}),
    ...(filters.availableOnly ? { stockOnHand: { gt: 0 } } : {}),
    ...(filters.featuredOnly ? { isFeatured: true } : {}),
  };
  const orderBy =
    filters.sort === "newest"
      ? [{ createdAt: "desc" as const }]
      : filters.sort === "price-asc"
        ? [{ priceMinor: "asc" as const }]
        : filters.sort === "price-desc"
          ? [{ priceMinor: "desc" as const }]
          : [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];
  const products = await getPrisma().product.findMany({ where, include: productInclude, orderBy, take: filters.take });
  return products.map(mapProduct);
}

async function getPublicProductBySlug(slug: string): Promise<Product | null> {
  const product = await getPrisma().product.findFirst({
    where: { slug, status: "ACTIVE", category: { isActive: true } },
    include: productInclude,
  });
  return product ? mapProduct(product) : null;
}

export {
  getPublicCategoryBySlug,
  getPublicProductBySlug,
  listPublicCategories,
  listPublicProducts,
  publicCatalogFilterSchema,
  type PublicCatalogFilters,
};
