import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { CartPageContent } from "@/components/cart/cart-page-content";
import { Container, Section } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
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
      <Section className="border-b border-border pb-12 pt-10">
        <Container>
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]} />
          <div className="mt-8 max-w-3xl">
            <p className="editorial-kicker text-muted-foreground">Carrito local</p>
            <h1 className="mt-5 break-words font-display text-[clamp(2.5rem,13vw,6rem)] font-medium leading-[0.9] tracking-[-0.05em] text-dark">
              Tus piezas seleccionadas
            </h1>
            <p className="mt-5 text-base leading-7 text-muted-foreground">
              Esta selección vive sólo en tu navegador y no reserva stock. Al continuar se registra una solicitud pendiente de confirmación.
            </p>
          </div>
        </Container>
      </Section>
      <Section className="pt-10">
        <Container>
          <CartPageContent products={products} idempotencyKey={randomUUID()} />
        </Container>
      </Section>
    </main>
  );
}
