import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

import { JewelryArt, jewelryKind } from "@/components/brand/jewelry-art";
import { ProductGrid } from "@/components/catalog/product-grid";
import { Container } from "@/components/layout/container";
import { CollectionList } from "@/components/store/collection-list";
import { Button } from "@/components/ui/button";
import { toCatalogItem, type Category, type Product } from "@/modules/catalog";
import { listPublicCategories, listPublicCollections, listPublicProducts } from "@/modules/persistence/public-catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const sectionTitle = "text-title text-[clamp(2rem,5vw,3.25rem)]";

function ProductSection({ id, title, products, href, linkLabel }: { id: string; title: string; products: Product[]; href: string; linkLabel: string }) {
  if (!products.length) return null;
  return (
    <section className="py-[calc(var(--section-space)/2)]" aria-labelledby={id}>
      <Container>
        <div className="flex items-end justify-between gap-6">
          <h2 id={id} className={sectionTitle}>{title}</h2>
          <Link href={href} className="link-underline inline-flex min-h-11 shrink-0 items-center text-sm">{linkLabel}</Link>
        </div>
        <ProductGrid items={products.map(toCatalogItem)} className="mt-7 sm:mt-9 md:grid-cols-4" />
      </Container>
    </section>
  );
}

function CategoryRail({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;
  return (
    <section className="py-[calc(var(--section-space)/2)]" aria-labelledby="categories-title">
      <Container>
        <h2 id="categories-title" className={sectionTitle}>Encontrá tu próxima pieza</h2>
      </Container>
      {/* En móvil asoma la siguiente categoría: se entiende que se desliza sin instrucciones. */}
      <ul className="scrollbar-none mx-auto mt-7 flex max-w-[var(--container-max)] snap-x gap-3 overflow-x-auto scroll-px-[var(--page-gutter)] px-[var(--page-gutter)] sm:mt-9 sm:gap-5 lg:gap-6">
        {categories.map((category) => (
          <li key={category.slug} className="group relative w-[42%] shrink-0 snap-start sm:w-[28%] lg:w-auto lg:min-w-52 lg:flex-1">
            <div className="relative aspect-[4/5] overflow-hidden bg-muted">
              {category.image ? (
                <Image src={category.image} alt="" fill sizes="(max-width: 640px) 45vw, 25vw" className="object-cover" />
              ) : (
                <span className="grid size-full place-items-center text-champagne"><JewelryArt kind={jewelryKind(category.name)} className="w-[48%]" /></span>
              )}
            </div>
            <h3 className="mt-3">
              <Link href={`/categorias/${category.slug}`} className="underline-offset-4 before:absolute before:inset-0 group-hover:underline group-hover:decoration-champagne">{category.name}</Link>
            </h3>
          </li>
        ))}
      </ul>
    </section>
  );
}

const assurances = [
  { title: "Materiales", text: "Plata 925 y 950, combinaciones de plata y oro y piezas con piedras.", href: "/catalogo", link: "Ver catálogo" },
  { title: "Atención directa", text: "La selección continúa por WhatsApp para coordinar cada detalle con vos.", href: "/contacto", link: "Contacto" },
  { title: "Desde Montevideo", text: "Hacemos envíos a todo Uruguay.", href: "/envios", link: "Cómo enviamos" },
];

export default async function HomePage() {
  const [categories, collections, featured, recent] = await Promise.all([
    listPublicCategories(),
    listPublicCollections(),
    listPublicProducts({ featuredOnly: true, take: 4 }),
    listPublicProducts({ sort: "newest", take: 8 }),
  ]);
  const featuredIds = new Set(featured.map((product) => product.id));
  const arrivals = recent.filter((product) => !featuredIds.has(product.id)).slice(0, 4);

  return (
    <main className="overflow-x-clip">
      <section className="grid lg:min-h-[min(calc(100svh-var(--header-height)),52rem)] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
        <div className="relative order-first aspect-[5/5.2] overflow-hidden bg-muted sm:aspect-[16/11] lg:order-last lg:aspect-auto">
          <Image
            src="/images/campaign/hero-bands.webp"
            alt="Dos anillos anchos de plata con bordes dorados sobre piedra clara"
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 1024px) 100vw, 56vw"
            className="hero-photo object-cover object-[78%_center]"
          />
        </div>
        <div className="hero-copy flex flex-col justify-center px-[var(--page-gutter)] pb-10 pt-8 lg:py-16 lg:pl-[max(var(--page-gutter),calc((100vw-var(--container-max))/2+var(--page-gutter)))] lg:pr-16">
          <h1 className="text-title text-[clamp(3.1rem,7.4vw,6.75rem)] leading-[0.96]">Belleza en cada detalle</h1>
          <p className="mt-5 max-w-sm leading-7 text-muted-foreground sm:text-lg sm:leading-8">Joyas de plata, oro y piedras con una mirada personal, cálida y contemporánea.</p>
          <div className="mt-7 sm:mt-9"><Button size="lg" className="w-full sm:w-auto" asChild><Link href="/catalogo">Explorar joyas</Link></Button></div>
        </div>
      </section>

      <div className="pt-[calc(var(--section-space)/2)]">
        <CategoryRail categories={categories} />
        <ProductSection id="featured-title" title="Destacados" products={featured} href="/catalogo" linkLabel="Ver catálogo" />
      </div>

      <section className="my-[calc(var(--section-space)/2)] bg-muted" aria-labelledby="editorial-title">
        <div className="mx-auto grid max-w-[var(--container-max)] lg:grid-cols-2">
          <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-[1/1.05]">
            <Image src="/images/campaign/editorial-spirals.webp" alt="Tres anillos circulares con espirales en azul, naranja y violeta sobre piedra oscura" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center px-[var(--page-gutter)] py-14 lg:px-20 lg:py-20">
            <h2 id="editorial-title" className="text-title text-[clamp(2.4rem,5.4vw,4.25rem)]">Piezas que no pasan desapercibidas</h2>
            <p className="mt-6 max-w-md leading-7 text-muted-foreground">Formas orgánicas, piedras y contrastes conviven en una selección pensada para descubrir sin apuro.</p>
            <Link href="/catalogo?orden=newest" className="link-underline mt-6 inline-flex min-h-11 items-center self-start">Descubrir las piezas</Link>
          </div>
        </div>
      </section>

      <ProductSection id="arrivals-title" title="Nuevos ingresos" products={arrivals} href="/catalogo?orden=newest" linkLabel="Ver más recientes" />

      {collections.length ? (
        <section className="py-[calc(var(--section-space)/2)]" aria-labelledby="collections-title">
          <Container>
            <h2 id="collections-title" className={sectionTitle}>Colecciones</h2>
            <CollectionList collections={collections.slice(0, 3)} titleAs="h3" className="mt-7 sm:mt-9" />
          </Container>
        </section>
      ) : null}

      <section className="pt-[calc(var(--section-space)/2)]" aria-labelledby="pendants-title">
        <Container>
          <h2 id="pendants-title" className="text-title max-w-3xl text-[clamp(2.4rem,6.4vw,5rem)]">Una pieza, una forma de expresarte</h2>
        </Container>
        <div className="relative mt-8 aspect-[4/3] sm:mt-12 sm:aspect-[21/9]">
          <Image src="/images/campaign/pendants-banner.webp" alt="Cinco dijes de cruz de plata con detalles de color sobre papel artesanal" fill sizes="100vw" className="object-cover object-[72%_center]" />
        </div>
      </section>

      <section className="py-[var(--section-space)]" aria-labelledby="trust-title">
        <Container>
          <h2 id="trust-title" className={sectionTitle}>Cercanía en cada paso</h2>
          <ul className="mt-8 grid border-t border-foreground/25 md:grid-cols-3 md:gap-10">
            {assurances.map((item) => (
              <li key={item.title} className="flex flex-col items-start border-b border-border py-7 md:border-0">
                <h3 className="text-lg font-medium">{item.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{item.text}</p>
                <Link href={item.href} className="link-underline mt-3 inline-flex min-h-11 items-center text-sm">{item.link}</Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </main>
  );
}
