import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, PackageOpen } from "lucide-react";

import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductGrid } from "@/components/catalog/product-grid";
import { ProductPurchasePanel } from "@/components/catalog/product-purchase-panel";
import { Container, Section } from "@/components/layout/container";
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
      <Section className="pb-8 pt-8"><Container><Breadcrumbs items={[
        { label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" },
        ...(category ? [{ label: category.name, href: `/categorias/${category.slug}` }] : []), { label: product.name },
      ]} /></Container></Section>
      <Section className="pt-0"><Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(22rem,0.8fr)] lg:gap-20">
          <ProductGallery images={product.images} productName={product.name} />
          <div className="lg:sticky lg:top-32 lg:self-start">
            <span className={`inline-flex min-h-8 items-center border px-3 text-xs font-semibold ${product.availability === "available" ? "border-success/25 bg-success-soft text-success" : "border-border bg-muted text-muted-foreground"}`}>
              {product.availability === "available" ? "Disponible" : "Sin stock"}
            </span>
            <h1 className="mt-5 font-display text-5xl font-medium leading-[0.86] tracking-[-0.05em] text-dark sm:text-7xl">{product.name}</h1>
            <p className="mt-5 text-2xl font-semibold tabular-nums text-dark">{formatUyu(product.priceMinor)}</p>
            <dl className="mt-8 grid gap-4 border-y border-border py-6 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Material</dt><dd className="font-semibold">{product.material}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Categoría</dt><dd className="font-semibold">{category ? <Link href={`/categorias/${category.slug}`}>{category.name}</Link> : "—"}</dd></div>
            </dl>
            <p className="mt-7 text-base leading-7 text-muted-foreground">{product.description}</p>
            <div className="mt-8"><ProductPurchasePanel product={product} /></div>
            <div className="mt-8 grid gap-3 border-y border-border py-5 text-sm text-muted-foreground">
              <p className="flex gap-3"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />Precio y disponibilidad actualizados desde el catálogo.</p>
              <p className="flex gap-3"><PackageOpen className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Agregar al carrito no reserva inventario.</p>
            </div>
          </div>
        </div>
      </Container></Section>
      {related.length ? <Section className="border-t border-border bg-surface/55"><Container>
        <h2 className="font-display text-4xl font-semibold tracking-[-0.035em]">También podés explorar</h2><ProductGrid products={related} className="mt-8" />
      </Container></Section> : null}
    </main>
  );
}
