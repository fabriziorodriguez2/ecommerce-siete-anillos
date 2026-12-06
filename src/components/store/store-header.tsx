"use client";

import { SiteHeader, type NavigationItem } from "@/components/navigation/site-header";
import { useCart } from "@/modules/cart";

const navigationItems: NavigationItem[] = [
  { label: "Novedades", href: "/catalogo?orden=newest" },
  { label: "Joyas", href: "/catalogo" },
  { label: "Categorías", href: "/#categorias" },
  { label: "Plata 925", href: "/catalogo?material=SILVER_925" },
  { label: "Plata 950", href: "/catalogo?material=SILVER_950" },
  { label: "Oro", href: "/catalogo?material=GOLD" },
  { label: "Plata y oro", href: "/catalogo?material=SILVER_GOLD" },
  { label: "Envíos", href: "/envios" },
  { label: "Contacto", href: "/contacto" },
];

// Dato confirmado en el brief.
const announcement = "Envíos a todo Uruguay";

function StoreHeader() {
  const { itemCount } = useCart();

  return (
    <SiteHeader
      items={navigationItems}
      announcement={announcement}
      cartCount={itemCount}
      searchHref="/catalogo#buscar"
      cartHref="/carrito"
    />
  );
}

export { StoreHeader };
