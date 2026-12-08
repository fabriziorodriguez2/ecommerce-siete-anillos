import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock3, MapPinned, PackageCheck, Truck } from "lucide-react";

import { Container, Section } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Envíos",
  description: "Información disponible sobre envíos de Siete Anillos en Uruguay.",
  alternates: { canonical: "/envios" },
};

const pendingItems = [
  { icon: Clock3, title: "Plazos", text: "Pendientes de confirmación según destino y modalidad." },
  { icon: PackageCheck, title: "Costos", text: "Se informarán antes de confirmar cada pedido." },
  { icon: MapPinned, title: "Cobertura", text: "El brief confirma envíos a todo Uruguay." },
];

export default function ShippingPage() {
  return (
    <main>
      <Section className="border-b border-border bg-surface/55">
        <Container>
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Envíos" }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Envíos</p>
              <h1 className="mt-4 max-w-4xl font-display text-6xl font-semibold leading-[0.86] tracking-[-0.05em] text-dark sm:text-7xl">
                Llegamos a todo Uruguay.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground">
                La cobertura nacional está confirmada en el brief. Los detalles operativos se acordarán por
                WhatsApp antes de confirmar una orden.
              </p>
            </div>
            <div className="grid size-24 place-items-center rounded-full bg-champagne-soft text-dark sm:size-32">
              <Truck className="size-10 sm:size-12" aria-hidden="true" />
            </div>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-4 md:grid-cols-3">
            {pendingItems.map((item) => (
              <article key={item.title} className="rounded-card border border-border bg-surface p-7 shadow-soft">
                <item.icon className="size-6 text-champagne" aria-hidden="true" />
                <h2 className="mt-5 font-display text-3xl font-semibold">{item.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>

          <div className="mt-12 grid gap-8 rounded-card bg-muted p-8 sm:p-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-[-0.035em]">Cómo funcionará</h2>
              <div className="mt-6 grid gap-4">
                {[
                  "Seleccionás las piezas en el carrito.",
                  "Continuás la consulta por WhatsApp.",
                  "El equipo confirma disponibilidad, envío y total final.",
                ].map((step) => (
                  <p key={step} className="flex gap-3 text-sm leading-6 text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {step}
                  </p>
                ))}
              </div>
            </div>
            <div className="self-end rounded-card bg-surface p-6 shadow-soft">
              <h3 className="font-semibold">Importante</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Abrir WhatsApp no confirma el envío del mensaje, la compra ni una reserva de stock.
              </p>
              <Button className="mt-5" asChild>
                <Link href="/catalogo">Explorar el catálogo</Link>
              </Button>
            </div>
          </div>
        </Container>
      </Section>
    </main>
  );
}
