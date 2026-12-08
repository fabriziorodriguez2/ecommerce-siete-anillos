import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";

import { InstagramIcon } from "@/components/brand/instagram-icon";
import { Container, Section } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Canales de contacto de Siete Anillos.",
  alternates: { canonical: "/contacto" },
};

export default function ContactPage() {
  return (
    <main>
      <Section>
        <Container>
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]} />
          <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(20rem,0.7fr)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Contacto</p>
              <h1 className="mt-4 max-w-3xl font-display text-6xl font-semibold leading-[0.86] tracking-[-0.05em] text-dark sm:text-7xl">
                Estamos para ayudarte a elegir.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground">
                Podés escribirnos por Instagram o WhatsApp para consultar por las piezas disponibles.
              </p>
            </div>

            <div className="grid gap-4">
              <a
                href="https://www.instagram.com/siete.anillos/"
                target="_blank"
                rel="noreferrer"
                className="group rounded-card border border-border bg-surface p-6 shadow-soft transition-transform hover:-translate-y-0.5"
              >
                <InstagramIcon className="size-6 text-champagne" aria-hidden="true" />
                <h2 className="mt-5 font-display text-3xl font-semibold">Instagram</h2>
                <p className="mt-2 text-sm text-muted-foreground">@siete.anillos</p>
              </a>

              <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
                <MessageCircle className="size-6 text-champagne" aria-hidden="true" />
                <h2 className="mt-5 font-display text-3xl font-semibold">WhatsApp</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  097 774 665. Tu selección y datos de entrega se preparan automáticamente desde el carrito.
                </p>
                <Button className="mt-5" asChild><a href="https://wa.me/59897774665" target="_blank" rel="noreferrer">Escribir por WhatsApp</a></Button>
              </div>

              <div className="rounded-card bg-muted p-6">
                <MapPin className="size-6 text-dark" aria-hidden="true" />
                <h2 className="mt-5 font-display text-3xl font-semibold">Montevideo</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Ubicación general confirmada. No se publica una dirección no provista.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-16 rounded-card bg-dark p-8 text-dark-foreground sm:p-12">
            <h2 className="font-display text-4xl font-semibold tracking-[-0.035em]">¿Querés explorar primero?</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-dark-foreground/65">
              Recorré los productos demostrativos para conocer la experiencia prevista.
            </p>
            <Button variant="secondary" className="mt-6" asChild>
              <Link href="/catalogo">Ver catálogo demo</Link>
            </Button>
          </div>
        </Container>
      </Section>
    </main>
  );
}
