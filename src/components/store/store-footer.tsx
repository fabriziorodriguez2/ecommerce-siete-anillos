import Link from "next/link";
import { Mail, MapPin } from "lucide-react";

import { InstagramIcon } from "@/components/brand/instagram-icon";
import { Wordmark } from "@/components/brand/wordmark";
import { Container } from "@/components/layout/container";

const footerGroups = [
  {
    title: "Explorar",
    links: [
      { label: "Catálogo", href: "/catalogo" },
      { label: "Anillos", href: "/categorias/anillos" },
      { label: "Collares", href: "/categorias/collares" },
      { label: "Pulseras", href: "/categorias/pulseras" },
    ],
  },
  {
    title: "Información",
    links: [
      { label: "Envíos", href: "/envios" },
      { label: "Contacto", href: "/contacto" },
      { label: "Carrito", href: "/carrito" },
    ],
  },
];

function StoreFooter() {
  return (
    <footer className="border-t border-dark-foreground/10 bg-dark py-12 text-dark-foreground sm:py-16">
      <Container>
        <div className="grid gap-12 md:grid-cols-[1.5fr_0.8fr_0.8fr]">
          <div>
            <Wordmark className="text-dark-foreground" />
            <p className="mt-5 max-w-sm font-display text-3xl leading-tight text-dark-foreground/82">
              Joyería en Montevideo, Uruguay.
            </p>
            <div className="mt-6 flex gap-2">
              <a
                href="https://www.instagram.com/siete.anillos/"
                target="_blank"
                rel="noreferrer"
                className="grid size-11 place-items-center rounded-full border border-dark-foreground/20 hover:bg-dark-foreground/10"
                aria-label="Instagram de Siete Anillos"
              >
                <InstagramIcon className="size-5" aria-hidden="true" />
              </a>
              <Link
                href="/contacto"
                className="grid size-11 place-items-center rounded-full border border-dark-foreground/20 hover:bg-dark-foreground/10"
                aria-label="Información de contacto"
              >
                <Mail className="size-5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-champagne">{group.title}</h2>
              <ul className="mt-4 grid gap-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-sm text-dark-foreground/70 hover:text-dark-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-dark-foreground/15 pt-6 text-xs text-dark-foreground/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Siete Anillos.</p>
          <p className="flex items-center gap-2">
            <MapPin className="size-4" aria-hidden="true" /> Montevideo, Uruguay
          </p>
        </div>
      </Container>
    </footer>
  );
}

export { StoreFooter };
