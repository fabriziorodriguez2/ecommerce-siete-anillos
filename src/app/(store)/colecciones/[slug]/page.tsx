import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogPage } from "@/components/catalog/catalog-page";
import { getServerEnv } from "@/lib/env/server";
import { listPublicCollections, listPublicProducts } from "@/modules/persistence/public-catalog";

type CollectionPageProps = { params: Promise<{ slug: string }> };

async function findCollection(slug: string) {
  return (await listPublicCollections()).find((collection) => collection.slug === slug);
}

function seoDescription(name: string) {
  return `Colección ${name} de Siete Anillos, joyería en Montevideo con envíos a todo Uruguay.`;
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const collection = await findCollection((await params).slug);
  if (!collection) return {};
  const description = collection.description || seoDescription(collection.name);
  const url = `/colecciones/${collection.slug}`;
  return {
    title: collection.name,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "es_UY", siteName: "Siete Anillos", title: collection.name, description, url },
  };
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { slug } = await params;
  const [collection, products] = await Promise.all([findCollection(slug), listPublicProducts({ collection: slug })]);
  if (!collection) notFound();
  return (
    <CatalogPage
      title={collection.name}
      description={collection.description}
      seoDescription={seoDescription(collection.name)}
      path={`/colecciones/${collection.slug}`}
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Colecciones", href: "/colecciones" }, { label: collection.name }]}
      products={products}
      siteUrl={getServerEnv().SITE_URL}
    />
  );
}
