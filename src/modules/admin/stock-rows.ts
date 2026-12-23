import type { AdminProduct } from "@/modules/admin/types";

/** Una unidad de stock ajustable: un producto simple o una combinación. */
export type StockRow = {
  /** Valor del selector de ajuste: "producto" o "producto:variante". */
  target: string;
  productId: string;
  productName: string;
  variantTitle: string | null;
  sku: string | null;
  stock: number;
  /** Las unidades sin asignar no se ajustan: se reparten desde la ficha. */
  adjustable: boolean;
  note: string | null;
};

export function stockRows(products: AdminProduct[]): StockRow[] {
  return products.flatMap((product): StockRow[] => {
    const base = { productId: product.id, productName: product.name };
    if (!product.hasVariants) {
      return [{ ...base, target: product.id, variantTitle: null, sku: null, stock: product.stockOnHand, adjustable: true, note: null }];
    }
    const variants = product.variants.map((variant) => ({
      ...base,
      target: `${product.id}:${variant.id}`,
      variantTitle: variant.title,
      sku: variant.sku,
      stock: variant.stockOnHand,
      adjustable: true,
      note: !variant.isActive ? "Oculta" : variant.availability === "ON_REQUEST" ? "A consultar" : null,
    }));
    return product.stockOnHand
      ? [{ ...base, target: product.id, variantTitle: "Unidades sin asignar", sku: null, stock: product.stockOnHand, adjustable: false, note: null }, ...variants]
      : variants;
  });
}
