"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Menu, Search, ShoppingBag } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import { ProductSearch } from "@/components/catalog/product-search";
import { Container } from "@/components/layout/container";
import { Sheet } from "@/components/ui/sheet";

type NavigationItem = {
  label: string;
  href: string;
};

type SiteHeaderProps = {
  /** Categorías y colecciones: se ven en la barra y encabezan el menú. */
  items: NavigationItem[];
  secondaryItems: NavigationItem[];
  cartCount?: number;
};

const iconButton = "grid size-11 place-items-center transition-colors hover:bg-muted";

function SiteHeader({ items, secondaryItems, cartCount = 0 }: SiteHeaderProps) {
  const menuRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const closeMenu = () => menuRef.current?.close();
  const currentPage = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <Container className="grid h-[var(--header-height)] grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 items-center">
          <button type="button" className={`${iconButton} -ml-2.5 lg:hidden`} aria-label="Abrir menú" onClick={() => menuRef.current?.showModal()}>
            <Menu className="size-5 stroke-[1.4]" aria-hidden="true" />
          </button>
          <nav aria-label="Navegación principal" className="hidden min-w-0 lg:block">
            {/* Los enlaces que no entran en una línea quedan recortados; el menú completo está en el pie. */}
            <ul className="-ml-3 flex h-11 flex-wrap overflow-hidden">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={currentPage(item.href)}
                    className="inline-flex min-h-11 items-center px-3 text-[0.8125rem] text-foreground/80 underline-offset-8 transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-champagne focus-visible:outline-offset-[-2px]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Wordmark />

        <div className="-mr-2.5 flex items-center justify-end">
          <button type="button" className={iconButton} aria-label="Buscar" onClick={() => searchRef.current?.showModal()}>
            <Search className="size-5 stroke-[1.4]" aria-hidden="true" />
          </button>
          <Link href="/carrito" className={iconButton} aria-label={`Carrito, ${cartCount} ${cartCount === 1 ? "pieza" : "piezas"}`}>
            <span className="relative">
              <ShoppingBag className="size-5 stroke-[1.4]" aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="absolute -right-2 -top-2 grid min-h-4 min-w-4 place-items-center rounded-full bg-dark px-1 text-[0.625rem] font-semibold leading-4 text-dark-foreground">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              ) : null}
            </span>
          </Link>
        </div>
      </Container>

      <Sheet ref={menuRef} side="left" title="Menú">
        <nav aria-label="Menú">
          <ul className="border-b border-border pb-4">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={closeMenu} aria-current={currentPage(item.href)} className="text-title flex min-h-13 items-center text-[1.75rem] aria-[current=page]:text-ring">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="pt-4">
            {secondaryItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={closeMenu} aria-current={currentPage(item.href)} className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Sheet>

      <Sheet ref={searchRef} side="right" title="Buscar">
        <ProductSearch onSearch={() => searchRef.current?.close()} />
        <ul className="mt-8" aria-label="Categorías">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => searchRef.current?.close()} className="flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </header>
  );
}

export { SiteHeader };
export type { NavigationItem };
