import { describe, expect, it } from "vitest";

import { makeProduct, makeRing } from "@/test/catalog-fixtures";
import {
  catalogFacets,
  combinationKey,
  emptyFilters,
  filterCatalog,
  findVariant,
  imagesForSelection,
  initialSelection,
  materialCodeFromLabel,
  parseFilters,
  priceForSelection,
  productStructuredData,
  recommendRingSize,
  selectValue,
  serializeFilters,
  toCatalogItem,
  valueState,
} from "./index";

describe("variantes", () => {
  const ring = makeRing();

  it("resuelve la combinación exacta sólo con todo elegido", () => {
    expect(findVariant(ring, { size: "s14" })).toBeNull();
    expect(findVariant(ring, { size: "s14", stone: "blue" })?.id).toBe("v14b");
    expect(findVariant(ring, { size: "s18", stone: "blue" })).toBeNull();
    expect(combinationKey(["b", "a"])).toBe(combinationKey(["a", "b"]));
  });

  it("distingue agotado, a consultar e inexistente según lo elegido", () => {
    expect(valueState(ring, { stone: "green" }, "size", "s16")).toBe("out-of-stock");
    expect(valueState(ring, { stone: "green" }, "size", "s18")).toBe("on-request");
    expect(valueState(ring, { stone: "blue" }, "size", "s18")).toBe("unavailable");
    expect(valueState(ring, {}, "size", "s16")).toBe("available");
  });

  it("conserva lo compatible y descarta sólo lo que impide la nueva elección", () => {
    expect(selectValue(ring, { size: "s14", stone: "green" }, "stone", "blue")).toEqual({ size: "s14", stone: "blue" });
    expect(selectValue(ring, { size: "s18", stone: "green" }, "stone", "blue")).toEqual({ stone: "blue" });
  });

  it("muestra el rango y las fotos que corresponden a la selección", () => {
    expect(priceForSelection(ring, {})).toMatchObject({ fromMinor: "150000", varies: true });
    expect(priceForSelection(ring, { stone: "blue" })).toMatchObject({ fromMinor: "170000", varies: false });
    expect(imagesForSelection(ring, { stone: "blue" }).map((image) => image.id)).toEqual(["img-azul", "img-general"]);
    expect(imagesForSelection(ring, {})).toHaveLength(3);
  });

  it("preselecciona la variante del enlace o los valores únicos", () => {
    expect(initialSelection(ring, "v16b")).toEqual({ size: "s16", stone: "blue" });
    expect(initialSelection(ring, "no-existe")).toEqual({});
  });
});

describe("filtros del catálogo", () => {
  const products = [makeRing(), makeProduct({ featured: true, material: "Oro", categorySlug: "dijes", createdAt: "2026-02-01T00:00:00.000Z" })];
  const items = products.map(toCatalogItem);
  const names = (changes: Partial<typeof emptyFilters>) => filterCatalog(items, { ...emptyFilters, ...changes }).map((item) => item.slug);

  it("exige talle, piedra, precio y disponibilidad sobre la misma combinación", () => {
    expect(names({ sizes: ["16"], colors: ["Azul"], availableOnly: true })).toEqual(["anillo-aurora"]);
    expect(names({ sizes: ["16"], colors: ["Verde esmeralda"], availableOnly: true })).toEqual([]);
    expect(names({ sizes: ["18"], colors: ["Azul"] })).toEqual([]);
    expect(names({ minPrice: "1600", maxPrice: "1700" })).toEqual(["anillo-aurora"]);
  });

  it("busca sin tildes ni mayúsculas y ordena por precio y novedad", () => {
    expect(names({ query: "AURÓRA" })).toEqual(["anillo-aurora"]);
    expect(names({ sort: "price-asc" })).toEqual(["anillo-simple", "anillo-aurora"]);
    expect(names({ sort: "price-desc" })).toEqual(["anillo-aurora", "anillo-simple"]);
    expect(names({ sort: "newest" })).toEqual(["anillo-simple", "anillo-aurora"]);
  });

  it("guarda y recupera los filtros desde la URL e ignora valores inválidos", () => {
    const filters = { ...emptyFilters, query: "luna", materials: ["Oro" as const], sizes: ["14"], colors: ["Azul"], minPrice: "100", availableOnly: true, sort: "price-asc" as const };
    const materials = ["Oro", "Plata 925"] as const;
    expect(parseFilters(new URLSearchParams(serializeFilters(filters, materialCodeFromLabel)), materials, materialCodeFromLabel)).toEqual(filters);
    expect(parseFilters(new URLSearchParams("orden=x&desde=-1&material=NADA"), materials, materialCodeFromLabel)).toEqual(emptyFilters);
  });

  it("sólo ofrece filtros con productos", () => {
    const category = (slug: string) => ({ slug, name: slug, description: "" });
    expect(catalogFacets(products, [category("anillos"), category("dijes"), category("vacia")])).toMatchObject({
      categories: [{ slug: "anillos" }, { slug: "dijes" }], sizes: ["14", "16", "18"], colors: [{ label: "Azul" }, { label: "Verde esmeralda" }],
    });
  });
});

describe("talles y datos estructurados", () => {
  const rows = [
    { sizeLabel: "12", diameterHundredths: 1655, circumferenceHundredths: 5200 },
    { sizeLabel: "14", diameterHundredths: 1719, circumferenceHundredths: 5400 },
    { sizeLabel: "16", diameterHundredths: 1783, circumferenceHundredths: 5600 },
  ];

  it("recomienda el talle más cercano, avisa cuando queda entre dos y no extrapola", () => {
    expect(recommendRingSize(rows, "circumference", 5410)).toMatchObject({ kind: "match", row: { sizeLabel: "14" } });
    expect(recommendRingSize(rows, "circumference", 5500)).toMatchObject({ row: { sizeLabel: "16" }, alternative: { sizeLabel: "14" } });
    expect(recommendRingSize(rows, "diameter", 1719)).toMatchObject({ row: { sizeLabel: "14" } });
    expect(recommendRingSize(rows, "circumference", 6500)).toEqual({ kind: "out-of-range" });
    expect(recommendRingSize([], "circumference", 5400)).toEqual({ kind: "out-of-range" });
  });

  it("publica una oferta por variante y omite las que se venden por consulta", () => {
    const context = { siteUrl: "https://t.test", productUrl: "https://t.test/productos/x", categoryName: "Anillos" };
    const data = productStructuredData(makeRing(), context);
    expect(data).toMatchObject({ "@type": "ProductGroup", variesBy: ["https://schema.org/size", "https://schema.org/color"] });
    expect(data?.hasVariant).toHaveLength(4);
    expect(data?.hasVariant).toContainEqual(expect.objectContaining({ size: "16", color: "Verde esmeralda", offers: expect.objectContaining({ price: "1500.00", availability: "https://schema.org/OutOfStock" }) }));
    expect(productStructuredData(makeProduct(), context)).toMatchObject({ "@type": "Product", offers: { price: "1350.00" } });
    expect(productStructuredData(makeProduct({ images: [] }), context)).toBeNull();
  });
});
