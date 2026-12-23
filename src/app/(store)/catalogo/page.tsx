import type { Metadata } from "next";

import { CatalogPage } from "@/components/catalog/catalog-page";
import { getServerEnv } from "@/lib/env/server";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

const seoDescription = "Joyas disponibles en Montevideo, con envíos a todo Uruguay y consultas por WhatsApp.";

export const metadata: Metadata = {
  title: "Catálogo",
  description: seoDescription,
  alternates: { canonical: "/catalogo" },
  openGraph: {
    type: "website", locale: "es_UY", siteName: "Siete Anillos", url: "/catalogo",
    title: "Catálogo de joyas · Siete Anillos",
    description: seoDescription,
  },
};

export default async function CatalogRoute() {
  const [products, categories] = await Promise.all([listPublicProducts(), listPublicCategories()]);
  return (
    <CatalogPage
      title="Catálogo"
      seoDescription={seoDescription}
      path="/catalogo"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo" }]}
      products={products}
      categories={categories}
      siteUrl={getServerEnv().SITE_URL}
    />
  );
}
