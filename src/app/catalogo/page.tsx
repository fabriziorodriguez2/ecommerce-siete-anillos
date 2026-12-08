import type { Metadata } from "next";

import { CatalogExperience } from "@/components/catalog/catalog-experience";
import { Container, Section } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { getServerEnv } from "@/lib/env/server";
import { materialCodes, materialLabels, materials } from "@/modules/catalog";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Catálogo de joyas disponibles de Siete Anillos.",
  alternates: { canonical: "/catalogo" },
  openGraph: {
    type: "website", locale: "es_UY", siteName: "Siete Anillos", url: "/catalogo",
    title: "Catálogo de joyas · Siete Anillos",
    description: "Explorá joyas disponibles en Montevideo, con envíos a todo Uruguay.",
  },
};

type CatalogPageProps = {
  searchParams: Promise<{ q?: string; categoria?: string; material?: string; precio?: string; orden?: string; disponibles?: string }>;
};

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const selectedCodes = (params.material?.split(",") ?? []).filter((value) => materialCodes.includes(value as never));
  const price = ["under-3000", "3000-4000", "over-4000"].includes(params.precio ?? "") ? params.precio as "under-3000" | "3000-4000" | "over-4000" : undefined;
  const sort = ["featured", "newest", "price-asc", "price-desc"].includes(params.orden ?? "") ? params.orden as "featured" | "newest" | "price-asc" | "price-desc" : undefined;
  const products = await listPublicProducts({
    q: params.q,
    category: params.categoria && params.categoria !== "all" ? params.categoria : undefined,
    material: selectedCodes as (typeof materialCodes)[number][],
    price,
    sort,
    availableOnly: params.disponibles === "1",
  });
  const categories = await listPublicCategories();
  const siteUrl = getServerEnv().SITE_URL;

  return (
    <main>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Catálogo de joyas de Siete Anillos",
        description: "Joyas disponibles en Montevideo, con envíos a todo Uruguay y consultas por WhatsApp.",
        url: `${siteUrl}/catalogo`,
        inLanguage: "es-UY",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: products.length,
          itemListElement: products.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: product.name,
            url: `${siteUrl}/productos/${product.slug}`,
          })),
        },
      }} />
      <Section className="border-b border-border pb-12 pt-10 sm:pb-16">
        <Container>
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Catálogo" }]} />
          <div className="mt-8 max-w-4xl">
            <p className="editorial-kicker text-muted-foreground">Catálogo</p>
            <h1 className="mt-5 break-words font-display text-[clamp(3.25rem,17vw,6rem)] font-medium leading-[0.84] tracking-[-0.055em] text-dark">Joyas para explorar</h1>
            <p className="mt-5 text-base leading-7 text-muted-foreground">Explorá las piezas publicadas y su disponibilidad actual.</p>
          </div>
        </Container>
      </Section>
      <Section className="pt-8" id="buscar">
        <Container>
          <CatalogExperience products={products} categories={categories} materials={materials}
            initialQuery={params.q ?? ""} initialCategory={params.categoria ?? "all"}
            initialMaterials={selectedCodes.map((code) => materialLabels[code as keyof typeof materialLabels])}
            initialPrice={price ?? "all"}
            initialSort={sort ?? "featured"}
            initialAvailableOnly={params.disponibles === "1"} />
        </Container>
      </Section>
    </main>
  );
}
