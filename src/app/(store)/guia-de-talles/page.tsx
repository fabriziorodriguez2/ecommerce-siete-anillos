import type { Metadata } from "next";

import { SizeGuide } from "@/components/guides/size-guide";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { buildInquiryMessage, buildWhatsAppUrl } from "@/integrations/whatsapp/message";
import { getPublicStoreSettings, getPublishedSizeGuide } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = {
  title: "Guía de talles",
  description: "Cómo medir un anillo o tu dedo para conocer tu talle.",
  alternates: { canonical: "/guia-de-talles" },
};

export default async function SizeGuidePage() {
  const [guide, settings] = await Promise.all([getPublishedSizeGuide(), getPublicStoreSettings()]);
  const whatsappUrl = settings.whatsappPhone ? buildWhatsAppUrl(settings.whatsappPhone, buildInquiryMessage({ reason: "size-help" })) : null;
  return (
    <main>
      <PageHero breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Guía de talles" }]} title="Guía de talles" />
      <Container className="pb-[var(--section-space)]">
        <div className="max-w-5xl"><SizeGuide guide={guide} whatsappUrl={whatsappUrl} /></div>
      </Container>
    </main>
  );
}
