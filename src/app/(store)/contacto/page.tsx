import type { Metadata } from "next";

import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { buildInquiryMessage, buildWhatsAppUrl } from "@/integrations/whatsapp/message";
import { getPublicStoreSettings } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escribinos por WhatsApp o Instagram para consultar por las joyas de Siete Anillos.",
  alternates: { canonical: "/contacto" },
};

function readablePhone(phone: string) {
  return phone.startsWith("598") ? `0${phone.slice(3, 5)} ${phone.slice(5, 8)} ${phone.slice(8)}` : `+${phone}`;
}

export default async function ContactPage() {
  const { whatsappPhone } = await getPublicStoreSettings();
  const channels = [
    ...(whatsappPhone
      ? [{ name: "WhatsApp", detail: readablePhone(whatsappPhone), href: buildWhatsAppUrl(whatsappPhone, buildInquiryMessage({ reason: "general" })), action: "Escribir por WhatsApp" }]
      : []),
    { name: "Instagram", detail: "@siete.anillos", href: "https://www.instagram.com/siete.anillos/", action: "Ver Instagram" },
  ];
  return (
    <main>
      <PageHero
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
        title="Estamos para ayudarte a elegir"
        description="Escribinos para consultar por una pieza, una medida o un pedido que ya hiciste."
      />
      <Container className="pb-[var(--section-space)]">
        <ul className="max-w-4xl border-t border-foreground/25">
          {channels.map((channel) => (
            <li key={channel.name} className="grid items-center gap-x-8 gap-y-1 border-b border-border py-7 sm:grid-cols-[10rem_1fr_auto]">
              <h2 className="text-title text-3xl">{channel.name}</h2>
              <p className="tabular-nums text-muted-foreground">{channel.detail}</p>
              <a href={channel.href} target="_blank" rel="noreferrer" className="link-underline inline-flex min-h-11 items-center text-sm">{channel.action}</a>
            </li>
          ))}
          <li className="grid items-center gap-x-8 gap-y-1 border-b border-border py-7 sm:grid-cols-[10rem_1fr]">
            <h2 className="text-title text-3xl">Dónde</h2>
            <p className="text-muted-foreground">Montevideo, Uruguay. Hacemos envíos a todo el país.</p>
          </li>
        </ul>
      </Container>
    </main>
  );
}
