import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { CollectionList } from "@/components/store/collection-list";
import { Button } from "@/components/ui/button";
import { listPublicCollections } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Colecciones",
  description: "Colecciones de joyas de Siete Anillos.",
  alternates: { canonical: "/colecciones" },
};

export default async function CollectionsPage() {
  const collections = await listPublicCollections();
  return (
    <main>
      <PageHero breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Colecciones" }]} title="Colecciones" />
      <Container className="pb-[var(--section-space)]">
        {collections.length ? <CollectionList collections={collections} /> : (
          <EmptyState title="Todavía no hay colecciones publicadas" description="Mientras tanto podés recorrer todas las piezas." action={<Button asChild><Link href="/catalogo">Ver catálogo</Link></Button>} />
        )}
      </Container>
    </main>
  );
}
