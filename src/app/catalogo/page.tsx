import type { Metadata } from "next";

import { CatalogExperience } from "@/components/catalog/catalog-experience";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { materialCodes, materialLabels, materials } from "@/modules/catalog";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Catálogo de joyas disponibles de Siete Anillos.",
  alternates: { canonical: "/catalogo" },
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

  return (
    <main>
      <PageHero
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo" }]}
        title="Joyas"
      />
      <Section className="scroll-mt-32 pt-10 sm:pt-12" id="buscar">
        <Container>
          {/* key: los enlaces del header cambian filtros sin desmontar la página; reiniciamos el estado local. */}
          <CatalogExperience key={JSON.stringify(params)} products={products} categories={categories} materials={materials}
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
