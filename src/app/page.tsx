import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

import { ProductGrid } from "@/components/catalog/product-grid";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { Button } from "@/components/ui/button";
import type { Category, Product } from "@/modules/catalog";
import { listPublicCategories, listPublicProducts } from "@/modules/persistence/public-catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

const materialLinks = [
  { label: "Plata 925", href: "/catalogo?material=SILVER_925" },
  { label: "Plata 950", href: "/catalogo?material=SILVER_950" },
  { label: "Oro", href: "/catalogo?material=GOLD" },
  { label: "Plata y oro", href: "/catalogo?material=SILVER_GOLD" },
  { label: "Con piedras", href: "/catalogo?material=STONES" },
];

const steps = [
  "Agregá las piezas al carrito. Todavía no se reservan.",
  "Dejanos tu nombre y teléfono y seguimos la conversación por WhatsApp.",
  "Te confirmamos disponibilidad, total y envío. Recién ahí el pedido queda confirmado.",
];

const textLink = "inline-flex min-h-11 items-center text-sm font-semibold text-dark underline decoration-champagne decoration-2 underline-offset-[0.4rem] hover:decoration-dark";

function ProductSection({ id, title, products, href, linkLabel }: { id: string; title: string; products: Product[]; href: string; linkLabel: string }) {
  if (!products.length) return null;

  return (
    <section className="py-[var(--section-space)]" aria-labelledby={id}>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <SectionHeading id={id} title={title} />
          <Link href={href} className={textLink}>
            {linkLabel}
          </Link>
        </div>
        <ProductGrid products={products} className="mt-10" />
      </Container>
    </section>
  );
}

function CategoryTile({ category }: { category: Category }) {
  return (
    <li>
      <Link href={`/categorias/${category.slug}`} className="group block focus-visible:outline-offset-4">
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          {category.image ? (
            <Image src={category.image} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
          ) : null}
        </div>
        <h3 className="mt-3 font-display text-2xl font-medium text-dark decoration-champagne underline-offset-4 group-hover:underline">
          {category.name}
        </h3>
      </Link>
    </li>
  );
}

export default async function HomePage() {
  const [categories, featuredProducts, recentProducts] = await Promise.all([
    listPublicCategories(),
    listPublicProducts({ featuredOnly: true, take: 4 }),
    listPublicProducts({ sort: "newest", take: 8 }),
  ]);
  const featuredIds = new Set(featuredProducts.map((product) => product.id));
  const newProducts = recentProducts.filter((product) => product.isNew && !featuredIds.has(product.id)).slice(0, 4);

  return (
    <main>
      {/* En escritorio la foto ocupa la mitad derecha para que la cadena no cruce el título. */}
      <section className="relative overflow-hidden bg-champagne-soft" aria-labelledby="home-hero-title">
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/9] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-1/2">
          <Image
            src="/images/demo/necklace-organic.png"
            alt="Collar de plata con un disco de oro sobre lino y piedra clara"
            fill
            preload
            fetchPriority="high"
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover object-[center_62%]"
          />
        </div>
        <Container className="relative">
          <div className="max-w-lg py-10 md:max-w-[46%] md:flex md:min-h-[clamp(30rem,70vh,42rem)] md:flex-col md:justify-center md:py-20">
            <h1
              id="home-hero-title"
              className="text-balance font-display text-[clamp(3rem,6.5vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.02em] text-dark"
            >
              Joyas de plata, oro y piedras
            </h1>
            <p className="mt-5 max-w-sm text-lg leading-7 text-foreground/80">
              Desde Montevideo, con envíos a todo Uruguay.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button size="lg" asChild>
                <Link href="/catalogo">Ver joyas</Link>
              </Button>
              <Link href="/catalogo?orden=newest" className={textLink}>
                Novedades
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {categories.length ? (
        <section id="categorias" className="scroll-mt-32 pt-[var(--section-space)]" aria-labelledby="home-categories">
          <Container>
            <SectionHeading id="home-categories" title="Categorías" />
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
              {categories.map((category) => (
                <CategoryTile key={category.slug} category={category} />
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <ProductSection id="home-featured" title="Destacadas" products={featuredProducts} href="/catalogo" linkLabel="Ver todas las joyas" />

      <section className="bg-muted" aria-labelledby="home-materials">
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-square md:aspect-auto md:min-h-[36rem]">
            <Image
              src="/images/demo/ring-smoky-stone.png"
              alt="Anillo de plata con piedra ahumada"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center px-[var(--page-gutter)] py-14 md:px-12 lg:px-20">
            <SectionHeading id="home-materials" title="Elegí por material" />
            <ul className="mt-8 max-w-md">
              {materialLinks.map((material) => (
                <li key={material.href} className="border-b border-dark/15 first:border-t">
                  <Link
                    href={material.href}
                    className="flex min-h-16 items-center font-display text-3xl text-dark decoration-champagne underline-offset-[0.35rem] hover:underline"
                  >
                    {material.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ProductSection id="home-new" title="Novedades" products={newProducts} href="/catalogo?orden=newest" linkLabel="Ver todas las novedades" />

      <section className="border-t border-border py-[var(--section-space)]" aria-labelledby="home-steps">
        <Container className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div>
            <SectionHeading id="home-steps" title="Cómo hacer un pedido" description="No hace falta crear una cuenta ni pagar online." />
            <Link href="/envios" className={`${textLink} mt-4`}>
              Envíos
            </Link>
          </div>
          <ol className="grid">
            {steps.map((step, index) => (
              <li key={step} className="grid grid-cols-[2.5rem_1fr] border-t border-border py-6 text-lg leading-7 last:border-b">
                <span className="font-display text-2xl text-muted-foreground">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="pb-[var(--section-space)]" aria-labelledby="home-instagram">
        <Container>
          <div className="grid grid-cols-3 gap-3 sm:gap-4 md:grid-cols-[1fr_1fr_1fr_1.3fr] md:items-end">
            <Image
              src="/images/editorial/anillos-borde-dorado.webp"
              alt="Dos anillos anchos de acabado satinado y bordes dorados"
              width={222}
              height={292}
              sizes="(min-width: 768px) 22vw, 30vw"
              className="h-auto w-full bg-muted"
            />
            <Image
              src="/images/editorial/anillo-piedra-roja.webp"
              alt="Anillo con piedra roja facetada"
              width={222}
              height={292}
              sizes="(min-width: 768px) 22vw, 30vw"
              className="h-auto w-full bg-muted"
            />
            <Image
              src="/images/editorial/anillo-espiral.webp"
              alt="Anillo con una espiral violeta sobre madera"
              width={238}
              height={316}
              sizes="(min-width: 768px) 22vw, 30vw"
              className="h-auto w-full bg-muted"
            />
            <div className="col-span-3 pt-4 md:col-span-1 md:pl-6">
              <h2 id="home-instagram" className="font-display text-3xl font-medium text-dark">
                Más piezas en Instagram
              </h2>
              <a href="https://www.instagram.com/siete.anillos/" target="_blank" rel="noreferrer" className={`${textLink} mt-2`}>
                @siete.anillos<span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
