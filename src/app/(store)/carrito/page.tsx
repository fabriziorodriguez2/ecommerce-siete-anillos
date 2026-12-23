import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { CartPageContent } from "@/components/cart/cart-page-content";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { listPublicProducts } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Carrito",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const products = await listPublicProducts();
  return (
    <main>
      <PageHero breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} title="Tu selección" />
      <Container className="pb-[var(--section-space)]">
        <CartPageContent products={products} idempotencyKey={randomUUID()} />
      </Container>
    </main>
  );
}
