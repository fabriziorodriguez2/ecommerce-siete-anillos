import type { Availability, Category, Material, Product, ProductImage, ProductOptionKind } from "@/modules/catalog/types";

/** Datos mínimos de una tarjeta y de los filtros: el catálogo no envía al navegador la ficha completa. */
type CatalogItem = {
  id: string;
  slug: string;
  name: string;
  searchText: string;
  categorySlug: string;
  material: Material;
  images: ProductImage[];
  priceMinor: string;
  compareAtPriceMinor?: string;
  priceVaries: boolean;
  availability: Availability;
  featured: boolean;
  isNew: boolean;
  createdAt: string;
  colors: CatalogColor[];
  /** Cada combinación vendible; en productos simples, una sola sin valores. */
  units: { priceMinor: string; status: Availability; facets: string[] }[];
};
type CatalogColor = { label: string; colorHex?: string; swatchSrc?: string };

type SortOrder = "featured" | "newest" | "price-asc" | "price-desc";
type CatalogFilters = {
  query: string;
  category: string;
  materials: Material[];
  sizes: string[];
  colors: string[];
  minPrice: string;
  maxPrice: string;
  availableOnly: boolean;
  sort: SortOrder;
};
type FilterParams = Pick<URLSearchParams, "get">;

const emptyFilters: CatalogFilters = {
  query: "", category: "", materials: [], sizes: [], colors: [], minPrice: "", maxPrice: "", availableOnly: false, sort: "featured",
};
const sortOrders: readonly SortOrder[] = ["featured", "newest", "price-asc", "price-desc"];

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").trim();
}

function facetKey(kind: ProductOptionKind, label: string) {
  return `${kind}:${normalize(label)}`;
}

function toCatalogItem(product: Product): CatalogItem {
  const offered = (optionIndex: number, valueId: string) => product.variants.some((variant) => variant.valueIds[optionIndex] === valueId);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    searchText: normalize(`${product.name} ${product.description} ${product.material}`),
    categorySlug: product.categorySlug,
    material: product.material,
    images: product.images.slice(0, 2),
    priceMinor: product.priceMinor,
    compareAtPriceMinor: product.compareAtPriceMinor,
    priceVaries: product.priceVaries,
    availability: product.availability,
    featured: product.featured,
    isNew: product.isNew,
    createdAt: product.createdAt,
    colors: product.options.flatMap((option, index) =>
      option.kind === "COLOR"
        ? option.values.filter((value) => offered(index, value.id)).map(({ label, colorHex, swatchSrc }) => ({ label, colorHex, swatchSrc }))
        : [],
    ),
    units: product.hasVariants
      ? product.variants.map((variant) => ({
          priceMinor: variant.priceMinor,
          status: variant.status,
          facets: product.options.flatMap((option, index) => {
            const value = option.values.find((item) => item.id === variant.valueIds[index]);
            return value ? [facetKey(option.kind, value.label)] : [];
          }),
        }))
      : [{ priceMinor: product.priceMinor, status: product.availability, facets: [] }],
  };
}

function wholePesos(value: string | null) {
  return value && /^\d{1,9}$/.test(value) ? value : "";
}

function parseFilters(params: FilterParams, materials: readonly Material[], codeOf: (material: Material) => string): CatalogFilters {
  const list = (name: string) => (params.get(name) ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const codes = list("material");
  const sort = params.get("orden") as SortOrder | null;
  const category = params.get("categoria") ?? "";
  return {
    query: params.get("q") ?? "",
    category: category === "all" ? "" : category,
    materials: materials.filter((material) => codes.includes(codeOf(material))),
    sizes: list("talle"),
    colors: list("piedra"),
    minPrice: wholePesos(params.get("desde")),
    maxPrice: wholePesos(params.get("hasta")),
    availableOnly: params.get("disponibles") === "1",
    sort: sort && sortOrders.includes(sort) ? sort : "featured",
  };
}

function serializeFilters(filters: CatalogFilters, codeOf: (material: Material) => string) {
  const params = new URLSearchParams();
  const set = (name: string, value: string) => { if (value) params.set(name, value); };
  set("q", filters.query.trim());
  set("categoria", filters.category);
  set("material", filters.materials.map(codeOf).join(","));
  set("talle", filters.sizes.join(","));
  set("piedra", filters.colors.join(","));
  set("desde", filters.minPrice);
  set("hasta", filters.maxPrice);
  set("disponibles", filters.availableOnly ? "1" : "");
  set("orden", filters.sort === "featured" ? "" : filters.sort);
  return params.toString();
}

function compareMinor(a: string, b: string) {
  const difference = BigInt(a) - BigInt(b);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

/**
 * Talle, piedra, precio y disponibilidad se exigen juntos sobre una misma combinación: no alcanza
 * con que el producto tenga el talle en un color y el color pedido en otro talle.
 */
function filterCatalog(items: CatalogItem[], filters: CatalogFilters) {
  const words = normalize(filters.query).split(/\s+/).filter(Boolean);
  const min = filters.minPrice ? BigInt(filters.minPrice) * 100n : null;
  const max = filters.maxPrice ? BigInt(filters.maxPrice) * 100n : null;
  const wanted = (kind: ProductOptionKind, labels: string[]) => labels.map((label) => facetKey(kind, label));
  const sizes = wanted("RING_SIZE", filters.sizes);
  const colors = wanted("COLOR", filters.colors);
  const matching = items.filter(
    (item) =>
      (!filters.category || item.categorySlug === filters.category) &&
      (!filters.materials.length || filters.materials.includes(item.material)) &&
      words.every((word) => item.searchText.includes(word)) &&
      item.units.some(
        (unit) =>
          (!sizes.length || sizes.some((key) => unit.facets.includes(key))) &&
          (!colors.length || colors.some((key) => unit.facets.includes(key))) &&
          (min === null || BigInt(unit.priceMinor) >= min) &&
          (max === null || BigInt(unit.priceMinor) <= max) &&
          (!filters.availableOnly || unit.status === "available"),
      ),
  );
  const byNewest = (a: CatalogItem, b: CatalogItem) => b.createdAt.localeCompare(a.createdAt);
  return matching.sort((a, b) => {
    if (filters.sort === "price-asc") return compareMinor(a.priceMinor, b.priceMinor) || byNewest(a, b);
    if (filters.sort === "price-desc") return compareMinor(b.priceMinor, a.priceMinor) || byNewest(a, b);
    if (filters.sort === "newest") return byNewest(a, b);
    return Number(b.featured) - Number(a.featured) || byNewest(a, b);
  });
}

type CatalogFacets = { categories: Category[]; materials: Material[]; sizes: string[]; colors: CatalogColor[] };

/** Sólo se ofrecen filtros que tienen al menos un producto. */
function catalogFacets(products: Product[], categories: Category[]): CatalogFacets {
  const sizes = new Map<string, string>();
  const colors = new Map<string, CatalogColor>();
  for (const product of products) {
    for (const [index, option] of product.options.entries()) {
      for (const value of option.values) {
        if (!product.variants.some((variant) => variant.valueIds[index] === value.id)) continue;
        const key = normalize(value.label);
        if (option.kind === "RING_SIZE" && !sizes.has(key)) sizes.set(key, value.label);
        if (option.kind === "COLOR" && !colors.has(key)) colors.set(key, { label: value.label, colorHex: value.colorHex, swatchSrc: value.swatchSrc });
      }
    }
  }
  const collator = new Intl.Collator("es", { numeric: true });
  return {
    categories: categories.filter((category) => products.some((product) => product.categorySlug === category.slug)),
    materials: [...new Set(products.map((product) => product.material))].sort(collator.compare),
    sizes: [...sizes.values()].sort(collator.compare),
    colors: [...colors.values()].sort((a, b) => collator.compare(a.label, b.label)),
  };
}

export {
  catalogFacets,
  emptyFilters,
  filterCatalog,
  parseFilters,
  serializeFilters,
  toCatalogItem,
  type CatalogColor,
  type CatalogFacets,
  type CatalogFilters,
  type CatalogItem,
  type SortOrder,
};
