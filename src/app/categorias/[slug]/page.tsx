import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogExperience } from "@/components/catalog/catalog-experience";
import { Container, Section } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { getServerEnv } from "@/lib/env/server";
import { materials } from "@/modules/catalog";
import { getPublicCategoryBySlug, listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await getPublicCategoryBySlug((await params).slug);
  return category ? {
    title: category.name,
    description: category.description || `Joyas de ${category.name}.`,
    alternates: { canonical: `/categorias/${category.slug}` },
    openGraph: {
      type: "website", locale: "es_UY", siteName: "Siete Anillos",
      title: category.name,
      description: category.description || `Joyas de ${category.name} disponibles en Siete Anillos.`,
      url: `/categorias/${category.slug}`,
    },
  } : {};
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, categories, products] = await Promise.all([
    getPublicCategoryBySlug(slug), listPublicCategories(), listPublicProducts({ category: slug }),
  ]);
  if (!category) notFound();
  const siteUrl = getServerEnv().SITE_URL;
  return (
    <main>
      <JsonLd data={[
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: siteUrl },
            { "@type": "ListItem", position: 2, name: "Catálogo", item: `${siteUrl}/catalogo` },
            { "@type": "ListItem", position: 3, name: category.name, item: `${siteUrl}/categorias/${category.slug}` },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: category.name,
          description: category.description || `Joyas de ${category.name} disponibles en Siete Anillos.`,
          url: `${siteUrl}/categorias/${category.slug}`,
          inLanguage: "es-UY",
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: products.length,
            itemListElement: products.map((product, index) => ({
              "@type": "ListItem", position: index + 1, name: product.name,
              url: `${siteUrl}/productos/${product.slug}`,
            })),
          },
        },
      ]} />
      <Section className="border-b border-border pb-12 pt-10"><Container>
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" }, { label: category.name }]} />
        <div className="mt-8 max-w-3xl">
          <p className="editorial-kicker text-muted-foreground">Categoría</p>
          <h1 className="mt-5 break-words font-display text-[clamp(3rem,16vw,6rem)] font-medium leading-[0.88] tracking-[-0.05em] text-dark">{category.name}</h1>
          {category.description ? <p className="mt-5 text-base leading-7 text-muted-foreground">{category.description}</p> : null}
        </div>
      </Container></Section>
      <Section className="pt-0"><Container>
        <CatalogExperience products={products} categories={categories} materials={materials} initialCategory={slug} lockCategory />
      </Container></Section>
    </main>
  );
}
