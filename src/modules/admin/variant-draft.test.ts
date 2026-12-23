import { describe, expect, it } from "vitest";

import type { AdminProduct } from "@/modules/admin/types";
import {
  addCombinations, addOption, addValues, draftFromProduct, draftPayload, draftPreview, draftProblem, duplicateVariant,
  missingCombinations, removeOption, removeValue, stockSummary, updateVariants, variantTitle, type VariantDraft,
} from "./variant-draft";

const simple: AdminProduct = {
  id: "p", slug: "anillo", name: "Anillo", categorySlug: "anillos", material: "Plata 925", priceMinor: "135000", compareAtPriceMinor: null,
  stockOnHand: 5, totalStock: 5, hasVariants: false, options: [], variants: [], collectionId: null, inquiryEnabled: true, inquiryMessage: "",
  status: "DRAFT", featured: false, description: "", images: [], updatedAt: "2026-01-01T00:00:00.000Z",
};

function ringDraft(): VariantDraft {
  let draft: VariantDraft = { ...draftFromProduct(simple), enabled: true };
  draft = addOption(draft, "RING_SIZE", "Talle");
  draft = addValues(draft, draft.options[0].id, "14, 16, 14,  ");
  draft = addOption(draft, "COLOR", "Piedra");
  return addValues(draft, draft.options[1].id, "Verde, Azul");
}
const titles = (draft: VariantDraft) => draft.variants.map((variant) => variantTitle(draft, variant));

describe("borrador de variantes", () => {
  it("genera sólo las combinaciones faltantes, en orden y sin repetir valores", () => {
    let draft = ringDraft();
    expect(draft.options[0].values.map((value) => value.label)).toEqual(["14", "16"]);
    expect(missingCombinations(draft)).toHaveLength(4);
    draft = addCombinations(draft, missingCombinations(draft).slice(2), "1500");
    draft = addCombinations(draft, missingCombinations(draft).slice(0, 1), "1500");
    expect(titles(draft)).toEqual(["14 · Verde", "16 · Verde", "16 · Azul"]);
    expect(missingCombinations(draft)).toHaveLength(1);
  });

  it("conserva precio y stock al sumar una característica y no duplica al quitarla", () => {
    let draft: VariantDraft = addOption({ ...draftFromProduct(simple), enabled: true }, "RING_SIZE", "Talle");
    draft = addValues(draft, draft.options[0].id, "14, 16");
    draft = addCombinations(draft, missingCombinations(draft), "1500");
    draft = updateVariants(draft, new Set([draft.variants[0].id]), { price: "1700", stock: "2" });
    draft = addOption(draft, "COLOR", "Piedra");
    const stoneId = draft.options[1].id;
    draft = addValues(draft, stoneId, "Verde, Azul");
    expect(titles(draft)).toEqual(["14 · Verde", "16 · Verde"]);
    expect(draft.variants[0]).toMatchObject({ price: "1700", stock: "2" });
    draft = addCombinations(draft, missingCombinations(draft), "1500");
    expect(draft.variants).toHaveLength(4);
    draft = removeOption(draft, stoneId);
    expect(titles(draft)).toEqual(["14", "16"]);
    expect(draft.variants[0]).toMatchObject({ price: "1700", stock: "2" });
    expect(titles(removeValue(draft, draft.options[0].id, draft.options[0].values[0].id))).toEqual(["16"]);
  });

  it("duplica en una combinación libre sin copiar stock ni SKU, y hereda las fotos del color", () => {
    let draft = ringDraft();
    draft = addCombinations(draft, missingCombinations(draft).slice(0, 1), "1500");
    draft = updateVariants(draft, new Set([draft.variants[0].id]), { price: "1700", stock: "3", sku: "A-1", imageIds: ["foto-verde"] });
    const copy = duplicateVariant(draft, draft.variants[0].id);
    expect(copy.variants).toHaveLength(2);
    expect(copy.variants[1]).toMatchObject({ price: "1700", stock: "0", sku: "", imageIds: ["foto-verde"] });
    const all = addCombinations(draft, missingCombinations(draft), "1500");
    expect(all.variants.filter((variant) => variant.imageIds.length)).toHaveLength(2);
    expect(duplicateVariant(all, all.variants[0].id)).toBe(all);
  });

  it("controla el reparto del stock existente y exige motivo sólo cuando corresponde", () => {
    let draft = ringDraft();
    draft = addCombinations(draft, missingCombinations(draft), "1500");
    const [first, second] = draft.variants;
    const assign = (a: string, b: string) => updateVariants(updateVariants(draft, new Set([first.id]), { stock: a }), new Set([second.id]), { stock: b });
    expect(stockSummary(simple, assign("2", "1"))).toEqual({ pool: 5, added: 3, removed: 0, remaining: 2, needsReason: false });
    expect(draftProblem(assign("2", "1"), stockSummary(simple, assign("2", "1")))).toBeNull();
    const excess = assign("4", "2");
    expect(draftProblem(excess, stockSummary(simple, excess))).toBe("Estás asignando 6 unidades y sólo hay 5 sin asignar.");

    const stocked: AdminProduct = { ...simple, hasVariants: true, stockOnHand: 0, options: [{ id: "o", name: "Talle", kind: "RING_SIZE", values: [
      { id: "a", label: "14", colorHex: null, swatchImageId: null }, { id: "b", label: "16", colorHex: null, swatchImageId: null }] }],
      variants: ["a", "b"].map((id) => ({ id: `v-${id}`, title: id, valueIds: [id], sku: null, priceMinor: "135050", compareAtPriceMinor: null, availability: "STOCK", isActive: true, stockOnHand: 2, imageIds: [] })) };
    const edited = draftFromProduct(stocked);
    expect(edited.variants[0].price).toBe("1350.50");
    const increased = updateVariants(edited, new Set(["v-a"]), { stock: "3" });
    expect(draftProblem(increased, stockSummary(stocked, increased))).toBe("Indicá el motivo del cambio de stock.");
    // Quitar una combinación libera sus unidades para volver a repartirlas.
    expect(stockSummary(stocked, { ...edited, variants: [increased.variants[0]] })).toMatchObject({ pool: 2, remaining: 1, needsReason: false });
  });

  it("detecta importes ilegibles antes de guardar y envía unidades menores", () => {
    let draft = ringDraft();
    draft = addCombinations(draft, missingCombinations(draft), "1500,5");
    const check = (changes: object) => { const next = updateVariants(draft, new Set([draft.variants[0].id]), changes); return draftProblem(next, stockSummary(simple, next)); };
    expect(check({ price: "1.500" })).toBe("Revisá el precio de 14 · Verde.");
    expect(check({ compareAt: "100" })).toContain("debe ser mayor");
    expect(check({ stock: "-1" })).toBe("Revisá el stock de 14 · Verde.");
    expect(draftPayload(draft, "k").variants[0]).toMatchObject({ priceMinor: "150050", compareAtPriceMinor: null, stock: 0, expectedStock: 0 });
    expect(draftPayload({ ...draft, enabled: false }, "k")).toMatchObject({ enabled: false, options: [], variants: [] });
  });

  it("la vista previa refleja disponibilidad y oculta lo no publicado", () => {
    let draft = ringDraft();
    draft = addCombinations(draft, missingCombinations(draft), "1500");
    draft = updateVariants(draft, new Set([draft.variants[0].id]), { stock: "1" });
    draft = updateVariants(draft, new Set([draft.variants[1].id]), { availability: "ON_REQUEST" });
    draft = updateVariants(draft, new Set([draft.variants[3].id]), { isActive: false });
    expect(draftPreview(draft, simple).variants.map((variant) => variant.status)).toEqual(["available", "on-request", "out-of-stock"]);
  });
});
