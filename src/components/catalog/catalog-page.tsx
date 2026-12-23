import { CatalogExperience } from "@/components/catalog/catalog-experience";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import type { BreadcrumbItem } from "@/components/navigation/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { catalogFacets, toCatalogItem, type Category, type Product } from "@/modules/catalog";

type CatalogPageProps = {
  title: string;
  description?: string;
  /** Texto para buscadores cuando la página no tiene descripción propia. */
  seoDescription: string;
  path: string;
  breadcrumbs: BreadcrumbItem[];
  products: Product[];
  categories?: Category[];
  siteUrl: string;
};

/** Listado compartido por el catálogo, las categorías y las colecciones. */
function CatalogPage({ title, description, seoDescription, path, breadcrumbs, products, categories, siteUrl }: CatalogPageProps) {
  return (
    <main>
      <JsonLd data={[
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((item, index) => ({
            "@type": "ListItem", position: index + 1, name: item.label, item: `${siteUrl}${item.href ?? path}`,
          })),
        },
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${title} · Siete Anillos`,
          description: description || seoDescription,
          url: `${siteUrl}${path}`,
          inLanguage: "es-UY",
          isPartOf: { "@id": `${siteUrl}/#website` },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: products.length,
            itemListElement: products.map((product, index) => ({
              "@type": "ListItem", position: index + 1, name: product.name, url: `${siteUrl}/productos/${product.slug}`,
            })),
          },
        },
      ]} />
      <PageHero breadcrumbs={breadcrumbs} title={title} description={description} />
      <Container className="pb-[var(--section-space)]">
        <CatalogExperience items={products.map(toCatalogItem)} facets={catalogFacets(products, categories ?? [])} lockCategory={!categories} />
      </Container>
    </main>
  );
}

export { CatalogPage };
