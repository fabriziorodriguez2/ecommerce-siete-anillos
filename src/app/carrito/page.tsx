import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { CartPageContent } from "@/components/cart/cart-page-content";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { listPublicProducts } from "@/modules/persistence/public-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Carrito",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const products = await listPublicProducts();
  return (
    <main>
      <PageHero
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]}
        title="Carrito"
        description="Tu selección se guarda en este navegador y no reserva las piezas."
      />
      <Section className="pt-10 sm:pt-12">
        <Container>
          <CartPageContent products={products} idempotencyKey={randomUUID()} />
        </Container>
      </Section>
    </main>
  );
}
