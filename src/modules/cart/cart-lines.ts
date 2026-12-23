import { cartLineKey } from "@/modules/cart/cart-store";
import type { CartItem } from "@/modules/cart/types";
import { describeVariant, multiplyMinor, type Product, type ProductImage, type SelectedOption } from "@/modules/catalog";

/** Motivo por el que una línea guardada no se puede pedir tal como está. */
type CartLineIssue = "not-published" | "choose-options" | "out-of-stock" | "on-request";

type CartLine = {
  key: string;
  item: CartItem;
  name: string;
  href?: string;
  image?: ProductImage;
  options: SelectedOption[];
  unitPriceMinor: string;
  totalMinor: string;
  categorySlug: string;
  issue?: CartLineIssue;
};

/** El precio y la foto salen siempre del catálogo vigente; el navegador sólo guarda ids y cantidades. */
function resolveCartLine(item: CartItem, products: Product[]): CartLine {
  const key = cartLineKey(item);
  const product = products.find((candidate) => candidate.id === item.productId);
  if (!product) {
    return { key, item, name: "Pieza no disponible", options: [], unitPriceMinor: "0", totalMinor: "0", categorySlug: "", issue: "not-published" };
  }
  const variant = product.variants.find((candidate) => candidate.id === item.variantId);
  // El producto pasó a tener variantes, dejó de tenerlas o esa combinación ya no existe.
  const mismatch = product.hasVariants ? !variant : Boolean(item.variantId);
  const status = variant?.status ?? product.availability;
  const unitPriceMinor = variant?.priceMinor ?? product.priceMinor;
  const href = `/productos/${product.slug}`;
  return {
    key,
    item,
    name: product.name,
    href: variant ? `${href}?variante=${variant.id}` : href,
    image: product.images.find((image) => image.id && variant?.imageIds.includes(image.id)) ?? product.images[0],
    options: variant ? describeVariant(product, variant) : [],
    unitPriceMinor,
    totalMinor: multiplyMinor(unitPriceMinor, item.quantity),
    categorySlug: product.categorySlug,
    issue: mismatch ? "choose-options" : status === "available" ? undefined : status,
  };
}

export { resolveCartLine, type CartLine, type CartLineIssue };
