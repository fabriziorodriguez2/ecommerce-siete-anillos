import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductGrid } from "@/components/catalog/product-grid";
import { ProductPurchasePanel } from "@/components/catalog/product-purchase-panel";
import { Container, Section } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { formatUyu } from "@/modules/catalog";
import { getPublicCategoryBySlug, getPublicProductBySlug, listPublicProducts } from "@/modules/persistence/public-catalog";

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getPublicProductBySlug((await params).slug);
  return product ? {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description,
      url: `/productos/${product.slug}`,
      images: product.images[0] ? [{ url: product.images[0].src, alt: product.images[0].alt }] : undefined,
    },
  } : {};
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getPublicProductBySlug((await params).slug);
  if (!product) notFound();
  const [category, categoryProducts] = await Promise.all([
    getPublicCategoryBySlug(product.categorySlug), listPublicProducts({ category: product.categorySlug, take: 5 }),
  ]);
  const related = categoryProducts.filter((item) => item.id !== product.id).slice(0, 4);
  return (
    <main>
      <Container className="pt-2">
        <Breadcrumbs items={[
          { label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" },
          ...(category ? [{ label: category.name, href: `/categorias/${category.slug}` }] : []), { label: product.name },
        ]} />
      </Container>
      <Section className="pt-4 sm:pt-6"><Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(22rem,0.8fr)] lg:gap-16 xl:gap-20">
          <ProductGallery images={product.images} productName={product.name} />
          <div className="lg:sticky lg:top-36 lg:self-start">
            <h1 className="text-balance font-display text-[clamp(2.5rem,4.5vw,3.75rem)] font-medium leading-[1] tracking-[-0.015em] text-dark">{product.name}</h1>
            <p className="mt-4 text-2xl font-semibold tabular-nums text-dark">{formatUyu(product.priceMinor)}</p>
            <p className={`mt-2 text-sm font-semibold ${product.availability === "available" ? "text-success" : "text-muted-foreground"}`}>
              {product.availability === "available" ? "Disponible" : "Agotado"}
            </p>
            <p className="mt-6 whitespace-pre-line text-base leading-7 text-foreground/80">{product.description}</p>
            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Material</dt><dd>{product.material}</dd>
              {category ? <><dt className="text-muted-foreground">Categoría</dt><dd><Link href={`/categorias/${category.slug}`} className="underline underline-offset-4 hover:text-dark">{category.name}</Link></dd></> : null}
            </dl>
            <div className="mt-8 border-t border-border pt-8"><ProductPurchasePanel product={product} /></div>
            <p className="mt-8 border-t border-border pt-6 text-sm leading-6 text-muted-foreground">
              Enviamos a todo Uruguay. El costo y el plazo se acuerdan por WhatsApp antes de confirmar el pedido.{" "}
              <Link href="/envios" className="text-dark underline underline-offset-4">Envíos</Link>
            </p>
          </div>
        </div>
      </Container></Section>
      {related.length ? <section className="border-t border-border py-[var(--section-space)]" aria-labelledby="related-title"><Container>
        <SectionHeading id="related-title" title={category ? `Más en ${category.name}` : "Otras piezas"} />
        <ProductGrid products={related} className="mt-10" />
      </Container></section> : null}
    </main>
  );
}
