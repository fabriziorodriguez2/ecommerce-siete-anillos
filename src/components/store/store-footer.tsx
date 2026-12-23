import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { Container } from "@/components/layout/container";
import type { NavigationItem } from "@/components/navigation/site-header";
import { buildInquiryMessage, buildWhatsAppUrl } from "@/integrations/whatsapp/message";

type StoreFooterProps = { categories: NavigationItem[]; hasCollections: boolean; whatsappPhone: string | null };

const linkClass = "inline-flex min-h-11 items-center text-sm text-dark-foreground/75 underline-offset-4 transition-colors hover:text-dark-foreground hover:underline focus-visible:outline-champagne-soft";

function StoreFooter({ categories, hasCollections, whatsappPhone }: StoreFooterProps) {
  const groups = [
    {
      title: "Joyas",
      links: [
        { label: "Catálogo", href: "/catalogo" },
        ...categories,
        ...(hasCollections ? [{ label: "Colecciones", href: "/colecciones" }] : []),
      ],
    },
    {
      title: "Ayuda",
      links: [
        { label: "Guía de talles", href: "/guia-de-talles" },
        { label: "Envíos", href: "/envios" },
        { label: "Contacto", href: "/contacto" },
        { label: "Carrito", href: "/carrito" },
      ],
    },
  ];

  return (
    <footer className="bg-dark text-dark-foreground">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-12 py-14 md:grid-cols-[1.6fr_1fr_1fr_1fr] lg:py-20">
        <div className="col-span-2 md:col-span-1">
          <Wordmark className="text-dark-foreground focus-visible:outline-champagne-soft" />
          <p className="text-title mt-5 max-w-60 text-2xl text-dark-foreground/85">Joyería en Montevideo, Uruguay.</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm text-champagne">{group.title}</h2>
            <ul className="mt-3">
              {group.links.map((link) => (
                <li key={link.href}><Link href={link.href} className={linkClass}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 md:col-span-1">
          <h2 className="text-sm text-champagne">Seguinos y escribinos</h2>
          <ul className="mt-3">
            <li><a href="https://www.instagram.com/siete.anillos/" target="_blank" rel="noreferrer" className={linkClass}>Instagram</a></li>
            {whatsappPhone ? (
              <li><a href={buildWhatsAppUrl(whatsappPhone, buildInquiryMessage({ reason: "general" }))} target="_blank" rel="noreferrer" className={linkClass}>WhatsApp</a></li>
            ) : null}
          </ul>
        </div>
      </Container>
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-dark-foreground/15 py-4 text-xs text-dark-foreground/65">
          <p>© {new Date().getFullYear()} Siete Anillos</p>
          <Link href="/admin/login" prefetch={false} className="inline-flex min-h-11 items-center hover:text-dark-foreground focus-visible:outline-champagne-soft">Administración</Link>
        </div>
      </Container>
    </footer>
  );
}

export { StoreFooter };
