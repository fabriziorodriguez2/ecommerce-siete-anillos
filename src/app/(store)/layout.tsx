import { AnnouncementBar } from "@/components/store/announcement-bar";
import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { CartProvider } from "@/modules/cart";
import { getPublicStoreSettings, listPublicCategories, listPublicCollections } from "@/modules/persistence/public-catalog";

// Navegación, anuncio y WhatsApp se administran desde el panel: nunca se resuelven durante el build.
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [categories, collections, settings] = await Promise.all([
    listPublicCategories(),
    listPublicCollections(),
    getPublicStoreSettings(),
  ]);
  const categoryLinks = categories.map(({ name, slug }) => ({ label: name, href: `/categorias/${slug}` }));

  return (
    <CartProvider>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-dark focus:px-5 focus:py-3 focus:text-sm focus:text-dark-foreground"
      >
        Ir al contenido
      </a>
      {settings.announcement ? <AnnouncementBar {...settings.announcement} /> : null}
      <StoreHeader categories={categoryLinks} hasCollections={collections.length > 0} />
      <div id="contenido" tabIndex={-1} className="outline-none">{children}</div>
      <StoreFooter categories={categoryLinks} hasCollections={collections.length > 0} whatsappPhone={settings.whatsappPhone} />
    </CartProvider>
  );
}
