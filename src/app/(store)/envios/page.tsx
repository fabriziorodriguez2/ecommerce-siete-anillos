import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Envíos",
  description: "Siete Anillos envía a todo Uruguay. Costos y plazos se coordinan antes de confirmar cada pedido.",
  alternates: { canonical: "/envios" },
};

const facts = [
  { title: "Cobertura", text: "Enviamos desde Montevideo a todo Uruguay." },
  { title: "Costo", text: "Depende de la localidad y la modalidad. Te lo informamos por WhatsApp antes de confirmar tu pedido." },
  { title: "Plazo", text: "Se coordina con vos según el destino y la disponibilidad de las piezas elegidas." },
];

const steps = [
  "Elegís las piezas y completás tus datos en el carrito.",
  "Seguís la conversación por WhatsApp, con el resumen de tu selección ya escrito.",
  "Te confirmamos disponibilidad, envío y total final.",
];

export default function ShippingPage() {
  return (
    <main>
      <PageHero breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Envíos" }]} title="Llegamos a todo Uruguay" />
      <Container className="grid gap-14 pb-[var(--section-space)] lg:grid-cols-2 lg:gap-24">
        <dl className="border-t border-foreground/25">
          {facts.map((fact) => (
            <div key={fact.title} className="grid gap-1 border-b border-border py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="font-medium">{fact.title}</dt>
              <dd className="text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">{fact.text}</dd>
            </div>
          ))}
        </dl>
        <section>
          <h2 className="text-title text-3xl sm:text-4xl">Cómo se coordina</h2>
          <ol className="mt-6 grid list-decimal gap-4 pl-5 leading-7 text-muted-foreground marker:text-foreground">
            {steps.map((step) => <li key={step} className="pl-2">{step}</li>)}
          </ol>
          <p className="mt-6 text-sm leading-6 text-muted-foreground">Enviar la solicitud no reserva las piezas: quedan reservadas cuando te confirmamos el pedido.</p>
          <Button className="mt-8" size="lg" asChild><Link href="/catalogo">Explorar el catálogo</Link></Button>
        </section>
      </Container>
    </main>
  );
}
