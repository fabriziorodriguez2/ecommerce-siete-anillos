"use client";

import { SiteHeader, type NavigationItem } from "@/components/navigation/site-header";
import { useCart } from "@/modules/cart";

const navigationItems: NavigationItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo", href: "/catalogo" },
  { label: "Categorías", href: "/#categorias" },
  { label: "Envíos", href: "/envios" },
  { label: "Contacto", href: "/contacto" },
];

function StoreHeader() {
  const { itemCount } = useCart();

  return (
    <SiteHeader
      items={navigationItems}
      cartCount={itemCount}
      searchHref="/catalogo#buscar"
      cartHref="/carrito"
    />
  );
}

export { StoreHeader };
