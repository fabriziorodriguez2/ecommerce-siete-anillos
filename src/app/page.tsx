import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Gem, MapPin, MessageCircle } from "lucide-react";

import { ProductGrid } from "@/components/catalog/product-grid";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import type { Product } from "@/modules/catalog";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

function ProductSelection({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <section className="scroll-reveal py-[var(--section-space)]" aria-labelledby="featured-title">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="editorial-kicker text-muted-foreground">Selección actual</p>
          <h2 id="featured-title" className="mt-4 max-w-3xl font-display text-5xl font-medium leading-[0.92] tracking-[-0.045em] sm:text-7xl">Piezas para mirar de cerca</h2>
        </div>
        <Link href="/catalogo" className="hidden min-h-11 items-center rounded-control bg-dark px-5 text-sm font-semibold text-dark-foreground transition-colors hover:bg-dark/85 sm:inline-flex">Ver catálogo</Link>
      </div>
      <ProductGrid products={products} className="reveal-grid mt-8" />
      <Button variant="outline" className="mt-8 w-full sm:hidden" asChild><Link href="/catalogo">Ver catálogo</Link></Button>
    </section>
  );
}

const trustItems = [
  { icon: Gem, title: "Materiales", text: "Plata 925 y 950, combinaciones de plata y oro y piezas con piedras." },
  { icon: MessageCircle, title: "Atención directa", text: "La selección continúa por WhatsApp para coordinar cada detalle." },
  { icon: MapPin, title: "Desde Montevideo", text: "La marca ofrece envíos a todo Uruguay." },
];

export default async function HomePage() {
  const [categories, featuredProducts, recentProducts] = await Promise.all([
    listPublicCategories(),
    listPublicProducts({ featuredOnly: true, take: 4 }),
    listPublicProducts({ sort: "newest", take: 8 }),
  ]);
  const products = featuredProducts.length ? featuredProducts : recentProducts.slice(0, 4);

  return (
    <main className="overflow-hidden">
      <section className="hero-scene relative min-h-[calc(100svh-7.5rem)] border-b border-border lg:min-h-[calc(100svh-8.75rem)]">
        <div className="absolute inset-0 bg-dark" aria-hidden="true" />
        <div className="hero-media absolute inset-0 overflow-hidden">
          <Image src="/images/campaign/hero-bands.webp" alt="Dos anillos anchos de plata con bordes dorados en una composición editorial" fill priority fetchPriority="high" sizes="100vw" className="object-cover object-[68%_center] opacity-85 lg:object-center lg:opacity-95" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,17,14,.9)_0%,rgba(20,17,14,.68)_42%,rgba(20,17,14,.08)_78%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(20,17,14,.38),transparent_45%)] lg:hidden" />
        </div>
        <Container className="relative z-10 flex min-h-[calc(100svh-7.5rem)] items-end pb-12 pt-24 lg:min-h-[calc(100svh-8.75rem)] lg:items-center lg:pb-0">
          <div className="hero-copy max-w-[46rem] text-dark-foreground">
            <p className="editorial-kicker text-dark-foreground/72">Joyería · Montevideo</p>
            <h1 className="mt-5 font-display text-[clamp(4.3rem,10vw,9.75rem)] font-medium leading-[0.76] tracking-[-0.065em]">Belleza en<br />cada detalle.</h1>
            <p className="mt-7 max-w-md text-base leading-7 text-dark-foreground/76 sm:text-lg">Joyas de plata, oro y piedras con una mirada personal, cálida y contemporánea.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" variant="secondary" asChild><Link href="/catalogo">Explorar joyas</Link></Button>
              <Button size="lg" variant="ghost" className="border border-dark-foreground/35 text-dark-foreground hover:bg-dark-foreground/10" asChild><Link href="#colecciones">Ver colecciones</Link></Button>
            </div>
          </div>
        </Container>
      </section>

      <Container>
        <section id="colecciones" className="scroll-reveal py-[var(--section-space)]" aria-labelledby="categories-title">
          <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:items-end">
            <div><p className="editorial-kicker text-muted-foreground">Explorá a tu manera</p><h2 id="categories-title" className="mt-4 font-display text-5xl font-medium leading-[0.9] tracking-[-0.045em] sm:text-7xl">Encontrá tu próxima pieza</h2></div>
            <p className="max-w-xl text-base leading-7 text-muted-foreground lg:justify-self-end">Recorré el catálogo por categoría y consultá precio y disponibilidad actual antes de continuar por WhatsApp.</p>
          </div>
          <div className="mt-10 grid gap-3 md:grid-cols-3">
            {categories.slice(0, 3).map((category) => (
              <Link key={category.slug} href={`/categorias/${category.slug}`} className="category-motion group flex min-h-28 items-center bg-surface/65 px-5 py-5 transition-colors hover:bg-surface md:min-h-40 md:px-7">
                <span><span className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">Categoría</span><span className="mt-2 block font-display text-4xl font-medium tracking-[-0.035em]">{category.name}</span></span>
              </Link>
            ))}
            {!categories.length ? <Link href="/catalogo" className="flex min-h-28 items-center bg-surface/65 px-5 py-5 font-display text-4xl">Ver catálogo</Link> : null}
          </div>
        </section>
        <ProductSelection products={products} />
      </Container>

      <section className="cinematic-section bg-dark py-[var(--section-space)] text-dark-foreground">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-20">
            <div className="relative mx-auto w-full max-w-[34rem] lg:mx-0">
              <div className="editorial-reveal relative aspect-[4/5] overflow-hidden rounded-[50%_50%_1.25rem_1.25rem]"><Image src="/images/campaign/editorial-spirals.webp" alt="Tres anillos circulares con espirales en azul, naranja y violeta sobre piedra oscura" fill sizes="(max-width: 1024px) 90vw, 42vw" className="object-cover" /></div>
            </div>
            <div className="reveal-copy max-w-xl lg:justify-self-end">
              <p className="editorial-kicker text-champagne-soft">Color, plata y forma</p>
              <h2 className="mt-5 font-display text-5xl font-medium leading-[0.88] tracking-[-0.05em] sm:text-7xl">Piezas que no pasan desapercibidas</h2>
              <p className="mt-6 text-base leading-7 text-dark-foreground/68">Formas orgánicas, piedras y contrastes conviven en una selección pensada para descubrir sin apuro.</p>
              <Button variant="secondary" size="lg" className="mt-8" asChild><Link href="/catalogo">Descubrir el catálogo</Link></Button>
            </div>
          </div>
        </Container>
      </section>

      <section className="pendant-cinematic relative min-h-[34rem] overflow-hidden lg:min-h-[42rem]">
        <Image src="/images/campaign/pendants-banner.webp" alt="Cinco dijes de cruz de plata con detalles de color sobre papel artesanal" fill sizes="100vw" className="object-cover object-[66%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(246,241,232,.99)_0%,rgba(246,241,232,.96)_68%,rgba(246,241,232,.35)_100%)] lg:bg-[linear-gradient(90deg,rgba(246,241,232,.98)_0%,rgba(246,241,232,.9)_38%,rgba(246,241,232,.05)_76%)]" />
        <Container className="relative flex min-h-[34rem] items-center lg:min-h-[42rem]">
          <div className="reveal-copy max-w-[19rem] sm:max-w-lg"><p className="editorial-kicker text-muted-foreground">Detalles artesanales</p><h2 className="mt-5 font-display text-4xl font-medium leading-[0.9] tracking-[-0.05em] sm:text-7xl">Una pieza, una forma de expresarte</h2><p className="mt-6 max-w-md leading-7 text-muted-foreground">Explorá dijes, cadenas, anillos y accesorios en el catálogo disponible.</p><Button className="mt-7" variant="outline" asChild><Link href="/catalogo">Ver todas las piezas</Link></Button></div>
        </Container>
      </section>

      <Container>
        <section className="py-[var(--section-space)]" aria-labelledby="trust-title">
          <div className="rounded-[2rem] border border-border/70 bg-surface/45 p-5 sm:p-8 lg:p-12">
            <div className="grid gap-7 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="max-w-2xl">
                <p className="editorial-kicker text-muted-foreground">Antes de elegir</p>
                <h2 id="trust-title" className="mt-4 break-words font-display text-[clamp(2.75rem,8vw,5rem)] font-medium leading-[0.9] tracking-[-0.05em]">Cercanía en cada paso</h2>
              </div>
              <Button variant="outline" size="lg" asChild>
                <Link href="/catalogo">Explorar el catálogo</Link>
              </Button>
            </div>

            <div className="trust-motion mt-5 grid gap-3 md:grid-cols-3">
              {trustItems.map((item, index) => (
                <article key={item.title} className="group min-w-0 rounded-[1.5rem] border border-border/75 bg-surface p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-champagne/55 hover:shadow-card sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <span className="grid size-11 place-items-center rounded-full bg-champagne-soft/65 text-champagne-foreground">
                      <item.icon className="size-5 stroke-[1.5]" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold tabular-nums tracking-[0.16em] text-muted-foreground/65">0{index + 1}</span>
                  </div>
                  <h3 className="mt-8 break-words font-display text-3xl font-medium leading-none tracking-[-0.035em]">{item.title}</h3>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Container>
    </main>
  );
}
