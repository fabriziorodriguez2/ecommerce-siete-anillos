import type { MetadataRoute } from "next";

import { getServerEnv } from "@/lib/env/server";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getServerEnv().SITE_URL;
  const [categories, products] = await Promise.all([listPublicCategories(), listPublicProducts()]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/envios`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contacto`, changeFrequency: "monthly", priority: 0.5 },
    ...categories.map((category) => ({ url: `${base}/categorias/${category.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((product) => ({
      url: `${base}/productos/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: product.images.map((image) => image.src),
    })),
  ];
}
