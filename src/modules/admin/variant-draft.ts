import type { AdminProduct } from "@/modules/admin/types";
import {
  combinationKey,
  decimalInputToMinor,
  minorToInput,
  priceRange,
  type Availability,
  type Product,
  type ProductOptionKind,
} from "@/modules/catalog";

/** Borrador del editor de variantes: importes como texto, tal como los escribe la persona. */
type DraftValue = { id: string; label: string; colorHex: string | null; swatchImageId: string | null };
type DraftOption = { id: string; name: string; kind: ProductOptionKind; values: DraftValue[] };
type DraftVariant = {
  id: string;
  /** `{ [optionId]: valueId }` */
  values: Record<string, string>;
  sku: string;
  price: string;
  compareAt: string;
  availability: "STOCK" | "ON_REQUEST";
  isActive: boolean;
  stock: string;
  expectedStock: number;
  imageIds: string[];
};
type VariantDraft = { enabled: boolean; options: DraftOption[]; variants: DraftVariant[]; stockReason: string };

const newId = () => crypto.randomUUID();
const DEFAULT_COLOR = "#8a8a8a";

function draftFromProduct(product: AdminProduct): VariantDraft {
  return {
    enabled: product.hasVariants,
    stockReason: "",
    options: product.options.map((option) => ({ ...option, values: option.values.map((value) => ({ ...value })) })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      values: Object.fromEntries(product.options.map((option, index) => [option.id, variant.valueIds[index]])),
      sku: variant.sku ?? "",
      price: minorToInput(variant.priceMinor),
      compareAt: variant.compareAtPriceMinor ? minorToInput(variant.compareAtPriceMinor) : "",
      availability: variant.availability,
      isActive: variant.isActive,
      stock: String(variant.stockOnHand),
      // Con las variantes desactivadas su stock ya volvió al producto: siempre parte del saldo real.
      expectedStock: variant.stockOnHand,
      imageIds: [...variant.imageIds],
    })),
  };
}

const draftKey = (options: DraftOption[], values: Record<string, string>) => combinationKey(options.map((option) => values[option.id] ?? ""));

function addOption(draft: VariantDraft, kind: ProductOptionKind, name: string): VariantDraft {
  return { ...draft, options: [...draft.options, { id: newId(), name, kind, values: [] }] };
}

/** Quitar una característica puede dejar combinaciones iguales: se conserva la primera de cada una. */
function removeOption(draft: VariantDraft, optionId: string): VariantDraft {
  const options = draft.options.filter((option) => option.id !== optionId);
  if (!options.length) return { ...draft, options, variants: [] };
  const seen = new Set<string>();
  const variants = draft.variants.flatMap((variant) => {
    const values = Object.fromEntries(Object.entries(variant.values).filter(([id]) => id !== optionId));
    const key = draftKey(options, values);
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ ...variant, values }];
  });
  return { ...draft, options, variants };
}

/** Admite varios valores separados por coma o salto de línea e ignora los repetidos. */
function addValues(draft: VariantDraft, optionId: string, text: string): VariantDraft {
  const option = draft.options.find((item) => item.id === optionId);
  if (!option) return draft;
  const known = new Set(option.values.map((value) => value.label.toLocaleLowerCase("es")));
  const added: DraftValue[] = [];
  for (const label of text.split(/[,;\n]/).map((part) => part.trim().replace(/\s+/g, " ").slice(0, 60))) {
    const key = label.toLocaleLowerCase("es");
    if (!label || known.has(key)) continue;
    known.add(key);
    added.push({ id: newId(), label, colorHex: option.kind === "COLOR" ? DEFAULT_COLOR : null, swatchImageId: null });
  }
  if (!added.length) return draft;
  return {
    ...draft,
    options: draft.options.map((item) => (item.id === optionId ? { ...item, values: [...item.values, ...added] } : item)),
    // Las combinaciones previas a la característica nueva toman su primer valor, con su precio y stock.
    variants: draft.variants.map((variant) =>
      variant.values[optionId] ? variant : { ...variant, values: { ...variant.values, [optionId]: added[0].id } },
    ),
  };
}

function updateValue(draft: VariantDraft, optionId: string, valueId: string, changes: Partial<DraftValue>): VariantDraft {
  return {
    ...draft,
    options: draft.options.map((option) =>
      option.id === optionId ? { ...option, values: option.values.map((value) => (value.id === valueId ? { ...value, ...changes } : value)) } : option,
    ),
  };
}

function removeValue(draft: VariantDraft, optionId: string, valueId: string): VariantDraft {
  return {
    ...draft,
    options: draft.options.map((option) => (option.id === optionId ? { ...option, values: option.values.filter((value) => value.id !== valueId) } : option)),
    variants: draft.variants.filter((variant) => variant.values[optionId] !== valueId),
  };
}

function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Combinaciones posibles que todavía no existen. */
function missingCombinations(draft: VariantDraft): Record<string, string>[] {
  if (!draft.options.length || draft.options.some((option) => !option.values.length)) return [];
  const existing = new Set(draft.variants.map((variant) => draftKey(draft.options, variant.values)));
  return draft.options
    .reduce<Record<string, string>[]>((rows, option) => rows.flatMap((row) => option.values.map((value) => ({ ...row, [option.id]: value.id }))), [{}])
    .filter((values) => !existing.has(draftKey(draft.options, values)));
}

/** Mantiene la tabla en el orden de las características, sin importar cuándo se creó cada fila. */
function sortVariants(draft: VariantDraft): VariantDraft {
  const positions = draft.options.map((option) => ({ id: option.id, order: new Map(option.values.map((value, index) => [value.id, index])) }));
  const variants = [...draft.variants].sort((a, b) => {
    for (const { id, order } of positions) {
      const difference = (order.get(a.values[id]) ?? 0) - (order.get(b.values[id]) ?? 0);
      if (difference) return difference;
    }
    return 0;
  });
  return { ...draft, variants };
}

/** Las filas nuevas heredan las fotos de su mismo color; el stock siempre empieza en cero. */
function addCombinations(draft: VariantDraft, combinations: Record<string, string>[], price: string): VariantDraft {
  const colorId = draft.options.find((option) => option.kind === "COLOR")?.id;
  const added = combinations.map((values): DraftVariant => {
    const sibling = colorId ? draft.variants.find((variant) => variant.values[colorId] === values[colorId]) : undefined;
    return {
      id: newId(), values, sku: "", price: sibling?.price ?? price, compareAt: "",
      availability: "STOCK", isActive: true, stock: "0", expectedStock: 0, imageIds: [...(sibling?.imageIds ?? [])],
    };
  });
  return sortVariants({ ...draft, variants: [...draft.variants, ...added] });
}

/** Copia precio, modalidad y fotos a la primera combinación libre más parecida; nunca el stock ni el SKU. */
function duplicateVariant(draft: VariantDraft, variantId: string): VariantDraft {
  const source = draft.variants.find((variant) => variant.id === variantId);
  const missing = missingCombinations(draft);
  if (!source || !missing.length) return draft;
  const similarity = (values: Record<string, string>) => draft.options.filter((option) => values[option.id] === source.values[option.id]).length;
  const target = missing.reduce((best, values) => (similarity(values) > similarity(best) ? values : best));
  const copy = { ...source, id: newId(), values: target, sku: "", stock: "0", expectedStock: 0, imageIds: [...source.imageIds] };
  return sortVariants({ ...draft, variants: [...draft.variants, copy] });
}

function updateVariants(draft: VariantDraft, ids: ReadonlySet<string>, changes: Partial<DraftVariant>): VariantDraft {
  return { ...draft, variants: draft.variants.map((variant) => (ids.has(variant.id) ? { ...variant, ...changes } : variant)) };
}

const stockNumber = (value: string) => (/^\d{1,6}$/.test(value.trim()) ? Number(value) : null);

type StockSummary = {
  /** Unidades del producto todavía no repartidas, contando las que liberan combinaciones eliminadas. */
  pool: number;
  added: number;
  removed: number;
  remaining: number;
  needsReason: boolean;
};

function stockSummary(product: Pick<AdminProduct, "stockOnHand" | "variants">, draft: VariantDraft): StockSummary {
  const kept = new Set(draft.variants.map((variant) => variant.id));
  const released = product.variants.reduce((total, variant) => total + (kept.has(variant.id) ? 0 : variant.stockOnHand), 0);
  const pool = product.stockOnHand + released;
  const deltas = draft.variants.map((variant) => (stockNumber(variant.stock) ?? variant.expectedStock) - variant.expectedStock);
  const added = deltas.reduce((total, delta) => total + Math.max(0, delta), 0);
  const removed = deltas.reduce((total, delta) => total + Math.max(0, -delta), 0);
  return { pool, added, removed, remaining: Math.max(0, pool - added), needsReason: removed > 0 || (pool === 0 && added > 0) };
}

/** Primer problema que impide guardar, en palabras de quien edita. El servidor vuelve a validar todo. */
function draftProblem(draft: VariantDraft, summary: StockSummary): string | null {
  if (!draft.enabled) return null;
  if (!draft.options.length) return "Agregá al menos una característica o desactivá las variantes.";
  if (draft.options.some((option) => !option.name.trim())) return "Escribí el nombre de cada característica.";
  const empty = draft.options.find((option) => !option.values.length);
  if (empty) return `Agregá al menos un valor en ${empty.name}.`;
  if (!draft.variants.length) return "Creá al menos una combinación.";
  for (const variant of draft.variants) {
    const title = variantTitle(draft, variant);
    const price = decimalInputToMinor(variant.price);
    if (price === null) return `Revisá el precio de ${title}.`;
    if (variant.compareAt.trim()) {
      const compareAt = decimalInputToMinor(variant.compareAt);
      if (compareAt === null || BigInt(compareAt) <= BigInt(price)) return `El precio anterior de ${title} debe ser mayor al precio actual.`;
    }
    if (stockNumber(variant.stock) === null) return `Revisá el stock de ${title}.`;
  }
  if (summary.pool > 0 && summary.added > summary.pool) {
    return `Estás asignando ${summary.added} unidades y sólo hay ${summary.pool} sin asignar.`;
  }
  if (summary.needsReason && draft.stockReason.trim().length < 3) return "Indicá el motivo del cambio de stock.";
  return null;
}

function variantTitle(draft: Pick<VariantDraft, "options">, variant: Pick<DraftVariant, "values">) {
  return draft.options
    .map((option) => option.values.find((value) => value.id === variant.values[option.id])?.label ?? "—")
    .join(" · ");
}

/** Contrato que valida el servidor. */
function draftPayload(draft: VariantDraft, saveKey: string) {
  // Sin variantes no se envía el borrador: una fila a medio escribir no debe impedir guardar la ficha.
  if (!draft.enabled) return { enabled: false, saveKey, stockReason: "", options: [], variants: [] };
  return {
    enabled: draft.enabled,
    saveKey,
    stockReason: draft.stockReason,
    options: draft.options,
    variants: draft.variants.map((variant) => ({
      id: variant.id,
      valueIds: draft.options.map((option) => variant.values[option.id]),
      sku: variant.sku,
      priceMinor: decimalInputToMinor(variant.price) ?? "",
      compareAtPriceMinor: variant.compareAt.trim() ? decimalInputToMinor(variant.compareAt) ?? "" : null,
      availability: variant.availability,
      isActive: variant.isActive,
      imageIds: variant.imageIds,
      expectedStock: variant.expectedStock,
      stock: stockNumber(variant.stock) ?? -1,
    })),
  };
}

/** El borrador con la forma que usa la tienda, para previsualizar con los mismos componentes. */
function draftPreview(draft: VariantDraft, product: Pick<AdminProduct, "images" | "priceMinor">): Pick<Product, "hasVariants" | "options" | "variants" | "priceMinor" | "images"> {
  const sources = new Map(product.images.map((image) => [image.id, image.src]));
  const variants = draft.variants.flatMap((variant) => {
    const priceMinor = decimalInputToMinor(variant.price);
    if (!variant.isActive || priceMinor === null) return [];
    const status: Availability = variant.availability === "ON_REQUEST" ? "on-request" : (stockNumber(variant.stock) ?? 0) > 0 ? "available" : "out-of-stock";
    return [{
      id: variant.id,
      valueIds: draft.options.map((option) => variant.values[option.id]),
      priceMinor,
      compareAtPriceMinor: decimalInputToMinor(variant.compareAt) ?? undefined,
      status,
      imageIds: variant.imageIds,
    }];
  });
  return {
    hasVariants: true,
    priceMinor: priceRange(variants)?.fromMinor ?? product.priceMinor,
    images: product.images,
    options: draft.options.map((option) => ({
      ...option,
      values: option.values.map((value) => ({
        id: value.id, label: value.label, colorHex: value.colorHex ?? undefined,
        swatchSrc: value.swatchImageId ? sources.get(value.swatchImageId) : undefined,
      })),
    })),
    variants,
  };
}

export {
  addCombinations,
  addOption,
  addValues,
  draftFromProduct,
  draftPayload,
  draftPreview,
  draftProblem,
  duplicateVariant,
  missingCombinations,
  moveItem,
  removeOption,
  removeValue,
  sortVariants,
  stockSummary,
  updateValue,
  updateVariants,
  variantTitle,
  type DraftOption,
  type DraftVariant,
  type VariantDraft,
};
