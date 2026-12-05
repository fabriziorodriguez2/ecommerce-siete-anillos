"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavigationItem = {
  label: string;
  href: string;
};

type SiteHeaderProps = {
  items: NavigationItem[];
  announcement?: string;
  cartCount?: number;
  searchHref?: string;
  cartHref?: string;
};

function isActive(pathname: string, href: string) {
  // Los enlaces con filtros o anclas apuntan a vistas parciales: no se marcan como página actual.
  if (href === "/" || /[?#]/.test(href)) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CartLink({ href, count }: { href: string; count: number }) {
  return (
    <Button variant="ghost" size="icon" asChild>
      <Link href={href} aria-label={`Carrito, ${count} productos`}>
        <span className="relative">
          <ShoppingBag aria-hidden="true" className="!size-5" strokeWidth={1.5} />
          {count > 0 ? (
            <span className="absolute -right-2.5 -top-2 grid min-h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-dark px-1 text-[0.625rem] font-bold leading-none text-dark-foreground">
              {count > 99 ? "99+" : count}
            </span>
          ) : null}
        </span>
      </Link>
    </Button>
  );
}

function SiteHeader({
  items,
  announcement,
  cartCount = 0,
  searchHref = "#buscar",
  cartHref = "#carrito",
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  // El menú se cierra solo al navegar: sólo está abierto para la ruta en la que se abrió.
  const menuOpen = openPath === pathname;

  return (
    <>
      {announcement ? (
        <p className="bg-dark px-4 py-2.5 text-center text-sm text-dark-foreground">{announcement}</p>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <Container>
          <div className="grid min-h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center gap-1 min-[360px]:gap-2 lg:min-h-20">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setOpenPath(menuOpen ? null : pathname)}
                aria-expanded={menuOpen}
                aria-controls="mobile-navigation"
              >
                {menuOpen ? <X aria-hidden="true" className="!size-5" /> : <Menu aria-hidden="true" className="!size-5" />}
                <span className="sr-only">{menuOpen ? "Cerrar navegación" : "Abrir navegación"}</span>
              </Button>
              <Link
                href={searchHref}
                className="hidden min-h-11 items-center gap-2 px-1 text-sm text-foreground underline-offset-4 hover:underline lg:inline-flex"
              >
                <Search className="size-4" aria-hidden="true" strokeWidth={1.75} />
                Buscar
              </Link>
            </div>

            <Wordmark withTagline />

            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" asChild className="lg:hidden">
                <Link href={searchHref} aria-label="Buscar">
                  <Search aria-hidden="true" className="!size-5" strokeWidth={1.5} />
                </Link>
              </Button>
              <CartLink href={cartHref} count={cartCount} />
            </div>
          </div>

          <nav aria-label="Navegación principal" className="hidden border-t border-border/70 lg:block">
            <ul className="flex items-center justify-center gap-1 xl:gap-3">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-12 items-center px-3 text-sm text-foreground/75 decoration-champagne decoration-2 underline-offset-[0.6rem] transition-colors hover:text-foreground",
                        active && "text-foreground underline",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </Container>

        {menuOpen ? (
          <nav
            id="mobile-navigation"
            aria-label="Navegación móvil"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-border bg-background lg:hidden"
          >
            <Container>
              <ul className="grid divide-y divide-border py-2">
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpenPath(null)}
                      className="flex min-h-14 items-center font-display text-2xl text-dark"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Container>
          </nav>
        ) : null}
      </header>
    </>
  );
}

export { SiteHeader };
export type { NavigationItem };
