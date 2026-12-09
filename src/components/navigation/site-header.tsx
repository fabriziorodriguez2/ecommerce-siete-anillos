import Link from "next/link";
import { LogIn, Menu, Search, ShoppingBag } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

type NavigationItem = {
  label: string;
  href: string;
};

type SiteHeaderProps = {
  items: NavigationItem[];
  cartCount?: number;
  searchHref?: string;
  cartHref?: string;
};

function NavigationLinks({ items, mobile = false }: { items: NavigationItem[]; mobile?: boolean }) {
  return (
    <nav aria-label={mobile ? "Navegación móvil" : "Navegación principal"}>
      <ul className={mobile ? "grid gap-1 py-3" : "flex items-center gap-1"}>
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={
                mobile
                  ? "flex min-h-11 items-center rounded-panel px-4 text-sm font-semibold hover:bg-muted"
                  : "inline-flex min-h-11 items-center px-4 text-[0.75rem] font-bold uppercase tracking-[0.11em] text-muted-foreground transition-colors hover:text-foreground"
              }
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SiteHeader({
  items,
  cartCount = 0,
  searchHref = "#buscar",
  cartHref = "#carrito",
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/92 backdrop-blur-xl">
      <Container className="max-w-[88rem]">
        <div className="flex min-h-[4.5rem] items-center justify-between gap-3 lg:min-h-20">
          <Wordmark />

          <div className="hidden lg:block">
            <NavigationLinks items={items} />
          </div>

          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" asChild className="hidden lg:inline-flex">
              <Link href="/admin/login">
                <LogIn aria-hidden="true" /> Ingresar
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="hidden min-[380px]:inline-flex"
            >
              <Link href={searchHref} aria-label="Buscar">
                <Search aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" asChild>
              <Link href={cartHref} aria-label={`Carrito, ${cartCount} productos`}>
                <span className="relative">
                  <ShoppingBag aria-hidden="true" />
                  {cartCount > 0 ? (
                    <span className="absolute -right-2.5 -top-2.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-dark px-1 text-[0.625rem] font-bold leading-4 text-dark-foreground">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  ) : null}
                </span>
              </Link>
            </Button>

            <details className="group relative lg:hidden">
              <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-control text-foreground transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                <Menu className="size-5" aria-hidden="true" />
                <span className="sr-only">Abrir navegación</span>
              </summary>
              <div className="absolute right-0 top-[calc(100%+0.5rem)] w-[min(20rem,calc(100vw-2rem))] rounded-card border border-border bg-surface p-2 shadow-lifted">
                <Link
                  href={searchHref}
                  className="flex min-h-11 items-center gap-3 rounded-panel px-4 text-sm font-semibold hover:bg-muted min-[380px]:hidden"
                >
                  <Search className="size-4" aria-hidden="true" />
                  Buscar
                </Link>
                <NavigationLinks items={items} mobile />
                <div className="border-t border-border p-2 pt-3">
                  <Button asChild className="w-full">
                    <Link href="/admin/login">
                      <LogIn aria-hidden="true" /> Ingresar como administrador
                    </Link>
                  </Button>
                </div>
              </div>
            </details>
          </div>
        </div>
      </Container>
    </header>
  );
}

export { SiteHeader };
export type { NavigationItem };
