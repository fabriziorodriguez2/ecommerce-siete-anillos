import type { Metadata } from "next";

import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Canales de contacto de Siete Anillos.",
};

export default function ContactPage() {
  return (
    <main>
      <PageHero breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]} title="Contacto" />

      <Section className="pt-10 sm:pt-14">
        <Container>
          <dl className="grid max-w-3xl">
            <div className="grid gap-1 border-t border-border py-6 sm:grid-cols-[12rem_1fr]">
              <dt className="font-display text-2xl text-dark">Instagram</dt>
              <dd>
                <a
                  href="https://www.instagram.com/siete.anillos/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center text-lg underline decoration-champagne decoration-2 underline-offset-[0.4rem] hover:decoration-dark"
                >
                  @siete.anillos<span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
              </dd>
            </div>
            <div className="grid gap-1 border-t border-border py-6 sm:grid-cols-[12rem_1fr]">
              <dt className="font-display text-2xl text-dark">WhatsApp</dt>
              {/* Pendiente: cargar el número comercial antes del lanzamiento. */}
              <dd className="pt-2 text-muted-foreground">Próximamente. Mientras tanto, escribinos por Instagram.</dd>
            </div>
            <div className="grid gap-1 border-y border-border py-6 sm:grid-cols-[12rem_1fr]">
              <dt className="font-display text-2xl text-dark">Ubicación</dt>
              <dd className="pt-2 text-muted-foreground">Montevideo, Uruguay. Hacemos envíos a todo el país.</dd>
            </div>
          </dl>
        </Container>
      </Section>
    </main>
  );
}
