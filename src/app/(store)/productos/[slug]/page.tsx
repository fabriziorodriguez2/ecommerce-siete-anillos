import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { jewelryKind } from "@/components/brand/jewelry-art";
import { ProductDetail } from "@/components/catalog/product-detail";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SizeGuide } from "@/components/guides/size-guide";
import { Container } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { Accordion } from "@/components/ui/accordion";
import { buildInquiryMessage, buildWhatsAppUrl } from "@/integrations/whatsapp/message";
import { getServerEnv } from "@/lib/env/server";
import { productStructuredData, toCatalogItem } from "@/modules/catalog";
import {
  getPublicCategoryBySlug,
  getPublicProductBySlug,
  getPublicStoreSettings,
  getPublishedSizeGuide,
  listPublicProducts,
} from "@/modules/persistence/public-catalog";

type ProductPageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ variante?: string | string[] }> };

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getPublicProductBySlug((await params).slug);
  if (!product) return {};
  const cover = product.images[0];
  return {
    title: product.name,
    description: product.description.slice(0, 300),
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "es_UY",
      siteName: "Siete Anillos",
      title: product.name,
      description: product.description.slice(0, 300),
      url: `/productos/${product.slug}`,
      images: cover ? [{ url: cover.src, alt: cover.alt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description.slice(0, 300),
      images: cover ? [cover.src] : undefined,
    },
  };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const [{ slug }, { variante }] = await Promise.all([params, searchParams]);
  const product = await getPublicProductBySlug(slug);
  if (!product) notFound();

  const isRing = /anillo|alianza/.test(product.categorySlug) || product.options.some((option) => option.kind === "RING_SIZE");
  const [category, categoryProducts, settings, publishedGuide] = await Promise.all([
    getPublicCategoryBySlug(product.categorySlug),
    listPublicProducts({ category: product.categorySlug, take: 5 }),
    getPublicStoreSettings(),
    isRing ? getPublishedSizeGuide() : null,
  ]);
  const related = categoryProducts.filter((item) => item.id !== product.id).slice(0, 4);
  const siteUrl = getServerEnv().SITE_URL;
  const productUrl = `${siteUrl}/productos/${product.slug}`;
  const breadcrumbs = [
    { label: "Inicio", href: "/" },
    { label: "Catálogo", href: "/catalogo" },
    ...(category ? [{ label: category.name, href: `/categorias/${category.slug}` }] : []),
    { label: product.name, href: `/productos/${product.slug}` },
  ];
  const structuredProduct = productStructuredData(product, { siteUrl, productUrl, categoryName: category?.name ?? product.categorySlug });
  const sizeHelpUrl = settings.whatsappPhone && product.inquiryEnabled
    ? buildWhatsAppUrl(settings.whatsappPhone, buildInquiryMessage({ reason: "size-help", productName: product.name, url: productUrl }))
    : null;

  return (
    <main>
      <JsonLd data={[
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((item, index) => ({
            "@type": "ListItem", position: index + 1, name: item.label, item: `${siteUrl}${item.href}`,
          })),
        },
        ...(structuredProduct ? [structuredProduct] : []),
      ]} />
      <Container className="pb-[var(--section-space)] lg:pt-4">
        <div className="hidden pb-3 lg:block"><Breadcrumbs items={breadcrumbs} /></div>
        <ProductDetail
          // Otra pieza es otra ficha: no hereda selección, cantidad ni avisos de la anterior.
          key={product.id}
          product={product}
          productUrl={productUrl}
          whatsappPhone={settings.whatsappPhone}
          artKind={jewelryKind(`${product.categorySlug} ${product.name}`)}
          isRing={isRing}
          initialVariantId={typeof variante === "string" ? variante : undefined}
          sizeGuide={isRing ? <SizeGuide guide={publishedGuide} whatsappUrl={sizeHelpUrl} /> : undefined}
          header={category ? <Link href={`/categorias/${category.slug}`} className="mb-1 inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:underline lg:hidden">{category.name}</Link> : null}
        >
          <Accordion title="Descripción" defaultOpen><p className="whitespace-pre-line break-words">{product.description}</p></Accordion>
          <Accordion title="Material"><p>{product.material}</p></Accordion>
          <Accordion title="Envíos y entrega">
            <p>Enviamos a todo Uruguay. El costo y el plazo se coordinan por WhatsApp según tu localidad, antes de confirmar el pedido.</p>
            <Link href="/envios" className="link-underline mt-2 inline-flex min-h-11 items-center text-foreground">Más sobre envíos</Link>
          </Accordion>
          <Accordion title="Cómo comprar">
            <ol className="grid list-decimal gap-1.5 pl-5">
              <li>Agregá las piezas al carrito y completá tus datos.</li>
              <li>Continuás la conversación por WhatsApp con el resumen ya escrito.</li>
              <li>Te confirmamos disponibilidad, envío y total final.</li>
            </ol>
          </Accordion>
        </ProductDetail>
      </Container>
      {related.length ? (
        <section className="border-t border-border py-[var(--section-space)]" aria-labelledby="related-title">
          <Container>
            <h2 id="related-title" className="text-title text-3xl sm:text-4xl">También en {category?.name.toLocaleLowerCase("es") ?? "el catálogo"}</h2>
            <ProductGrid items={related.map(toCatalogItem)} className="mt-8 md:grid-cols-4" />
          </Container>
        </section>
      ) : null}
    </main>
  );
}
