import type { Product, ProductImage, ProductOption, ProductVariant } from "@/modules/catalog/types";

/** Valor elegido por característica: `{ [optionId]: valueId }`. */
type VariantSelection = Record<string, string>;
type ValueState = "available" | "out-of-stock" | "on-request" | "unavailable";
type VariantProduct = Pick<Product, "hasVariants" | "options" | "variants">;
type SelectedOption = { name: string; value: string };

/** Identidad de una combinación, independiente del orden de las características. */
function combinationKey(valueIds: readonly string[]) {
  return [...valueIds].sort().join(":");
}

function matches(variant: ProductVariant, selection: VariantSelection, options: ProductOption[], ignoredOptionId?: string) {
  return options.every((option, index) => {
    const selected = selection[option.id];
    return option.id === ignoredOptionId || !selected || variant.valueIds[index] === selected;
  });
}

/** La variante exacta sólo existe cuando todas las características están elegidas. */
function findVariant(product: VariantProduct, selection: VariantSelection): ProductVariant | null {
  if (!product.options.length || product.options.some((option) => !selection[option.id])) return null;
  return product.variants.find((variant) => matches(variant, selection, product.options)) ?? null;
}

function missingOptions(product: VariantProduct, selection: VariantSelection) {
  return product.options.filter((option) => !selection[option.id]);
}

/** Estado de un valor según el resto de lo ya elegido. */
function valueState(product: VariantProduct, selection: VariantSelection, optionId: string, valueId: string): ValueState {
  const index = product.options.findIndex((option) => option.id === optionId);
  const candidates = product.variants.filter(
    (variant) => variant.valueIds[index] === valueId && matches(variant, selection, product.options, optionId),
  );
  if (!candidates.length) return "unavailable";
  if (candidates.some((variant) => variant.status === "available")) return "available";
  if (candidates.some((variant) => variant.status === "on-request")) return "on-request";
  return "out-of-stock";
}

/** Valores que participan de alguna combinación publicada; el resto no se muestra. */
function offeredValues(product: VariantProduct, option: ProductOption) {
  const index = product.options.findIndex((item) => item.id === option.id);
  return option.values.filter((value) => product.variants.some((variant) => variant.valueIds[index] === value.id));
}

/**
 * Aplica una elección y conserva las anteriores que sigan formando una combinación publicada.
 * Si alguna queda incompatible se descarta, en lugar de bloquear la elección nueva.
 */
function selectValue(product: VariantProduct, selection: VariantSelection, optionId: string, valueId: string): VariantSelection {
  let next: VariantSelection = { [optionId]: valueId };
  for (const option of product.options) {
    const previous = selection[option.id];
    if (option.id === optionId || !previous) continue;
    const candidate = { ...next, [option.id]: previous };
    if (product.variants.some((variant) => matches(variant, candidate, product.options))) next = candidate;
  }
  return next;
}

/** Preselecciona sólo lo que no es una decisión: características con un único valor. */
function initialSelection(product: VariantProduct, variantId?: string): VariantSelection {
  const requested = product.variants.find((variant) => variant.id === variantId);
  if (requested) return Object.fromEntries(product.options.map((option, index) => [option.id, requested.valueIds[index]]));
  const selection: VariantSelection = {};
  for (const option of product.options) {
    const values = offeredValues(product, option);
    if (values.length === 1) selection[option.id] = values[0].id;
  }
  return selection;
}

function describeSelection(product: VariantProduct, selection: VariantSelection): SelectedOption[] {
  return product.options.flatMap((option) => {
    const value = option.values.find((item) => item.id === selection[option.id]);
    return value ? [{ name: option.name, value: value.label }] : [];
  });
}

function describeVariant(product: VariantProduct, variant: ProductVariant): SelectedOption[] {
  return product.options.flatMap((option, index) => {
    const value = option.values.find((item) => item.id === variant.valueIds[index]);
    return value ? [{ name: option.name, value: value.label }] : [];
  });
}

/**
 * Fotografías para la selección actual: primero las asociadas a las combinaciones compatibles y
 * después las generales. Las exclusivas de otras combinaciones no se muestran.
 */
function imagesForSelection(product: Pick<Product, "images"> & VariantProduct, selection: VariantSelection): ProductImage[] {
  const assigned = new Set(product.variants.flatMap((variant) => variant.imageIds));
  if (!assigned.size || !Object.keys(selection).length) return product.images;
  const matching = new Set(
    product.variants.filter((variant) => matches(variant, selection, product.options)).flatMap((variant) => variant.imageIds),
  );
  if (!matching.size) return product.images;
  const specific = product.images.filter((image) => image.id && matching.has(image.id));
  const general = product.images.filter((image) => !image.id || !assigned.has(image.id));
  return [...specific, ...general];
}

type PriceRange = { fromMinor: string; varies: boolean; compareAtMinor?: string };

function priceRange(variants: Pick<ProductVariant, "priceMinor" | "compareAtPriceMinor">[]): PriceRange | null {
  if (!variants.length) return null;
  const cheapest = variants.reduce((lowest, variant) => (BigInt(variant.priceMinor) < BigInt(lowest.priceMinor) ? variant : lowest));
  const varies = variants.some((variant) => variant.priceMinor !== cheapest.priceMinor);
  const sameCompareAt = variants.every((variant) => variant.compareAtPriceMinor === cheapest.compareAtPriceMinor);
  return {
    fromMinor: cheapest.priceMinor,
    varies,
    compareAtMinor: !varies && sameCompareAt ? cheapest.compareAtPriceMinor : undefined,
  };
}

/** Rango de precio de las combinaciones todavía compatibles con lo elegido. */
function priceForSelection(product: VariantProduct & Pick<Product, "priceMinor" | "compareAtPriceMinor">, selection: VariantSelection): PriceRange {
  const base = { fromMinor: product.priceMinor, varies: false, compareAtMinor: product.compareAtPriceMinor };
  if (!product.hasVariants) return base;
  return priceRange(product.variants.filter((variant) => matches(variant, selection, product.options))) ?? base;
}

export {
  combinationKey,
  describeSelection,
  describeVariant,
  findVariant,
  imagesForSelection,
  initialSelection,
  missingOptions,
  offeredValues,
  priceForSelection,
  priceRange,
  selectValue,
  valueState,
  type PriceRange,
  type SelectedOption,
  type ValueState,
  type VariantSelection,
};
