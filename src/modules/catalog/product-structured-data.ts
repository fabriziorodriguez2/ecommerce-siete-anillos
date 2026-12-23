import { minorToDecimalString } from "@/modules/catalog/money";
import type { Availability, Product, ProductOptionKind } from "@/modules/catalog/types";
import { describeVariant } from "@/modules/catalog/variants";

type StructuredDataContext = { siteUrl: string; productUrl: string; categoryName: string };

const variantProperty: Partial<Record<ProductOptionKind, "size" | "color">> = { RING_SIZE: "size", LENGTH: "size", COLOR: "color" };

function offer(priceMinor: string, status: Availability, url: string, { siteUrl }: StructuredDataContext) {
  return {
    "@type": "Offer",
    url,
    priceCurrency: "UYU",
    price: minorToDecimalString(priceMinor),
    availability: status === "available" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: { "@id": `${siteUrl}/#organization` },
  };
}

/**
 * `Product` para piezas simples y `ProductGroup` cuando hay variantes. Lo que se vende sólo por
 * consulta no declara oferta. Sin fotografía no se publica: los buscadores exigen imagen.
 */
function productStructuredData(product: Product, context: StructuredDataContext): Record<string, unknown> | null {
  if (!product.images.length) return null;
  const { productUrl } = context;
  const common = {
    name: product.name,
    description: product.description,
    brand: { "@type": "Brand", name: "Siete Anillos" },
    category: context.categoryName,
    material: product.material,
    url: productUrl,
  };
  const image = product.images.map((item) => item.src);
  if (!product.hasVariants) {
    return {
      "@context": "https://schema.org", "@type": "Product", "@id": `${productUrl}#product`, ...common, image,
      offers: offer(product.priceMinor, product.availability, productUrl, context),
    };
  }
  const properties = new Set(product.options.flatMap((option) => variantProperty[option.kind] ?? []));
  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${productUrl}#product`,
    ...common,
    image,
    productGroupID: product.id,
    ...(properties.size ? { variesBy: [...properties].map((property) => `https://schema.org/${property}`) } : {}),
    hasVariant: product.variants.filter((variant) => variant.status !== "on-request").map((variant) => {
      const url = `${productUrl}?variante=${variant.id}`;
      const images = product.images.filter((item) => item.id && variant.imageIds.includes(item.id)).map((item) => item.src);
      const attributes = product.options.flatMap((option, index) => {
        const property = variantProperty[option.kind];
        const value = option.values.find((item) => item.id === variant.valueIds[index]);
        return property && value ? [[property, value.label] as const] : [];
      });
      return {
        "@type": "Product",
        name: `${product.name} ${describeVariant(product, variant).map((item) => item.value).join(" · ")}`,
        image: images.length ? images : image,
        ...Object.fromEntries(attributes),
        offers: offer(variant.priceMinor, variant.status, url, context),
      };
    }),
  };
}

export { productStructuredData };
