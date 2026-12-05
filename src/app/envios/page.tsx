import type { Metadata } from "next";
import Link from "next/link";

import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";

export const metadata: Metadata = {
  title: "Envíos",
  description: "Información disponible sobre envíos de Siete Anillos en Uruguay.",
};

// Plazos y costos siguen pendientes de definición comercial: no inventar valores.
export default function ShippingPage() {
  return (
    <main>
      <PageHero
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Envíos" }]}
        title="Envíos"
        description="Enviamos a todo Uruguay."
      />

      <Section className="pt-10 sm:pt-14">
        <Container className="grid gap-12 md:grid-cols-[1fr_1fr] md:gap-20">
          <div className="grid content-start gap-8 text-lg leading-8">
            <p>
              El costo y el plazo dependen del destino. Te los pasamos por WhatsApp junto con la confirmación de
              disponibilidad, antes de cerrar el pedido.
            </p>
            <p className="text-muted-foreground">
              Abrir WhatsApp desde la tienda no confirma el envío del mensaje, la compra ni reserva las piezas.
            </p>
          </div>

          <div>
            <h2 className="font-display text-3xl font-medium text-dark">Paso a paso</h2>
            <ol className="mt-6 list-decimal space-y-3 pl-5 text-base leading-7 marker:text-muted-foreground">
              <li>Elegís las piezas y las agregás al carrito.</li>
              <li>Continuás la consulta por WhatsApp.</li>
              <li>Te confirmamos disponibilidad, envío y total.</li>
            </ol>
            <Link
              href="/catalogo"
              className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-dark underline decoration-champagne decoration-2 underline-offset-[0.4rem] hover:decoration-dark"
            >
              Ver joyas
            </Link>
          </div>
        </Container>
      </Section>
    </main>
  );
}
