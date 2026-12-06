import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/layout/container";

const footerGroups = [
  {
    title: "Tienda",
    links: [
      { label: "Todas las joyas", href: "/catalogo" },
      { label: "Novedades", href: "/catalogo?orden=newest" },
      { label: "Carrito", href: "/carrito" },
    ],
  },
  {
    title: "Materiales",
    links: [
      { label: "Plata 925", href: "/catalogo?material=SILVER_925" },
      { label: "Plata 950", href: "/catalogo?material=SILVER_950" },
      { label: "Oro", href: "/catalogo?material=GOLD" },
      { label: "Plata y oro", href: "/catalogo?material=SILVER_GOLD" },
      { label: "Con piedras", href: "/catalogo?material=STONES" },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { label: "Envíos", href: "/envios" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
];

function StoreFooter() {
  return (
    <footer className="bg-dark text-dark-foreground">
      <Container>
        <div className="grid gap-12 py-16 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Link href="/" className="inline-block rounded-full focus-visible:outline-offset-4">
              <Image
                src="/images/brand/siete-anillos-logo.webp"
                alt="Siete Anillos, en cada detalle"
                width={480}
                height={480}
                sizes="128px"
                className="size-32 rounded-full"
              />
            </Link>
            <p className="mt-6 text-sm leading-6 text-dark-foreground/65">
              Montevideo, Uruguay
              <br />
              <a
                href="https://www.instagram.com/siete.anillos/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center text-dark-foreground underline decoration-champagne underline-offset-4"
              >
                Instagram @siete.anillos<span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            </p>
          </div>

          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-semibold text-champagne">{group.title}</h2>
              <ul className="mt-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-sm text-dark-foreground/70 transition-colors hover:text-dark-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="border-t border-dark-foreground/10 py-6 text-sm text-dark-foreground/55">
          © {new Date().getFullYear()} Siete Anillos. Precios en pesos uruguayos.
        </p>
      </Container>
    </footer>
  );
}

export { StoreFooter };
