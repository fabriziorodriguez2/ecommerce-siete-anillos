"use client";

import { SiteHeader, type NavigationItem } from "@/components/navigation/site-header";
import { useCart } from "@/modules/cart";

const secondaryItems: NavigationItem[] = [
  { label: "Guía de talles", href: "/guia-de-talles" },
  { label: "Envíos", href: "/envios" },
  { label: "Contacto", href: "/contacto" },
];

function StoreHeader({ categories, hasCollections }: { categories: NavigationItem[]; hasCollections: boolean }) {
  const { itemCount } = useCart();
  const items = [
    { label: "Catálogo", href: "/catalogo" },
    ...categories,
    ...(hasCollections ? [{ label: "Colecciones", href: "/colecciones" }] : []),
  ];

  return <SiteHeader items={items} secondaryItems={secondaryItems} cartCount={itemCount} />;
}

export { StoreHeader };
