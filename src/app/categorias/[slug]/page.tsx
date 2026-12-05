import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogExperience } from "@/components/catalog/catalog-experience";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { materials } from "@/modules/catalog";
import { getPublicCategoryBySlug, listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await getPublicCategoryBySlug((await params).slug);
  return category ? {
    title: category.name,
    description: category.description || `Joyas de ${category.name}.`,
    alternates: { canonical: `/categorias/${category.slug}` },
  } : {};
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, categories, products] = await Promise.all([
    getPublicCategoryBySlug(slug), listPublicCategories(), listPublicProducts({ category: slug }),
  ]);
  if (!category) notFound();
  return (
    <main>
      <PageHero
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" }, { label: category.name }]}
        title={category.name}
        description={category.description || undefined}
      />
      <Section className="pt-10 sm:pt-12"><Container>
        <CatalogExperience products={products} categories={categories} materials={materials} initialCategory={slug} lockCategory />
      </Container></Section>
    </main>
  );
}
