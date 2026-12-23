import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogPage } from "@/components/catalog/catalog-page";
import { getServerEnv } from "@/lib/env/server";
import { getPublicCategoryBySlug, listPublicProducts } from "@/modules/persistence/public-catalog";

type CategoryPageProps = { params: Promise<{ slug: string }> };

function seoDescription(name: string) {
  return `${name} de Siete Anillos, joyería en Montevideo con envíos a todo Uruguay.`;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await getPublicCategoryBySlug((await params).slug);
  if (!category) return {};
  const description = category.description || seoDescription(category.name);
  const url = `/categorias/${category.slug}`;
  return {
    title: category.name,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "es_UY", siteName: "Siete Anillos", title: category.name, description, url },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, products] = await Promise.all([getPublicCategoryBySlug(slug), listPublicProducts({ category: slug })]);
  if (!category) notFound();
  return (
    <CatalogPage
      title={category.name}
      description={category.description}
      seoDescription={seoDescription(category.name)}
      path={`/categorias/${category.slug}`}
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" }, { label: category.name }]}
      products={products}
      siteUrl={getServerEnv().SITE_URL}
    />
  );
}
