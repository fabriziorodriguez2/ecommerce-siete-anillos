"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";

import { VariantOptionsEditor } from "@/components/admin/variant-options-editor";
import { VariantTable } from "@/components/admin/variant-table";
import { OptionSelector } from "@/components/catalog/variant-selector";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AdminProduct } from "@/modules/admin";
import {
  addCombinations,
  draftPreview,
  missingCombinations,
  stockSummary,
  variantTitle,
  type VariantDraft,
} from "@/modules/admin/variant-draft";
import { findVariant, formatUyu, imagesForSelection, priceForSelection, selectValue, type VariantSelection } from "@/modules/catalog";

type VariantEditorProps = {
  product: AdminProduct;
  draft: VariantDraft;
  /** Precio base vigente en el formulario: es el punto de partida de las combinaciones nuevas. */
  basePrice: string;
  onChange: (update: (draft: VariantDraft) => VariantDraft) => void;
};

const units = (count: number) => `${count} ${count === 1 ? "unidad" : "unidades"}`;

function MissingCombinations({ draft, basePrice, onChange }: Pick<VariantEditorProps, "draft" | "basePrice" | "onChange">) {
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const missing = missingCombinations(draft);
  if (!missing.length) return null;
  const rows = missing.map((values) => ({ values, title: variantTitle(draft, { values }) }));

  function create(combinations: Record<string, string>[]) {
    onChange((current) => addCombinations(current, combinations, basePrice));
    setChosen(new Set());
    setChoosing(false);
  }

  return (
    <div className="border border-champagne bg-champagne-soft/40 p-4 sm:p-5">
      <p className="text-sm">{missing.length === 1 ? "Hay 1 combinación sin crear." : `Hay ${missing.length} combinaciones sin crear.`} Creá sólo las que existen: el resto aparece como no disponible.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => create(missing)}>{missing.length === 1 ? "Crearla" : "Crear todas"}</Button>
        {missing.length > 1 ? <Button type="button" size="sm" variant="outline" aria-expanded={choosing} onClick={() => setChoosing((current) => !current)}>Elegir cuáles</Button> : null}
      </div>
      {choosing ? (
        <fieldset className="mt-4">
          <legend className="sr-only">Combinaciones para crear</legend>
          <div className="grid max-h-80 grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-4 overflow-y-auto">
            {rows.map(({ title }) => (
              <label key={title} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-dark"
                  checked={chosen.has(title)}
                  onChange={() => setChosen((current) => { const next = new Set(current); if (!next.delete(title)) next.add(title); return next; })}
                />
                {title}
              </label>
            ))}
          </div>
          <Button type="button" size="sm" className="mt-3" disabled={!chosen.size} onClick={() => create(rows.filter((row) => chosen.has(row.title)).map((row) => row.values))}>Crear seleccionadas</Button>
        </fieldset>
      ) : null}
    </div>
  );
}

function StorePreview({ draft, product }: Pick<VariantEditorProps, "draft" | "product">) {
  const [selection, setSelection] = useState<VariantSelection>({});
  const preview = useMemo(() => draftPreview(draft, product), [draft, product]);
  // Un valor eliminado del borrador deja de estar elegido.
  const valid = Object.fromEntries(preview.options.flatMap((option) => (option.values.some((value) => value.id === selection[option.id]) ? [[option.id, selection[option.id]]] : [])));
  const price = priceForSelection(preview, valid);
  const variant = findVariant(preview, valid);
  const image = imagesForSelection(preview, valid)[0];
  const status = !variant ? "Elegí las opciones para ver el resultado." : variant.status === "available" ? "Se puede agregar al carrito." : variant.status === "on-request" ? "Se consulta por WhatsApp." : "Aparece agotada.";

  return (
    <div className="grid gap-6 bg-background p-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:p-6">
      {image ? <div className="relative aspect-[4/5] w-36 bg-muted"><Image src={image.src} alt="" fill sizes="144px" className="object-cover" /></div> : null}
      <div className={cn("grid content-start gap-6", !image && "sm:col-span-2")}>
        <p className="text-lg tabular-nums">{price.varies ? "Desde " : ""}{formatUyu(price.fromMinor)}{price.compareAtMinor ? <s className="ml-2 text-sm text-muted-foreground">{formatUyu(price.compareAtMinor)}</s> : null}</p>
        {preview.options.map((option) => (
          <OptionSelector key={option.id} product={preview} option={option} selection={valid} onSelect={(optionId, valueId) => setSelection(selectValue(preview, valid, optionId, valueId))} />
        ))}
        <p className="text-sm text-muted-foreground" aria-live="polite">{status}</p>
      </div>
    </div>
  );
}

function VariantEditor({ product, draft, basePrice, onChange }: VariantEditorProps) {
  const reasonId = useId();
  const summary = stockSummary(product, draft);
  const exceeded = summary.pool > 0 && summary.added > summary.pool;

  return (
    <div className="grid gap-8">
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={draft.enabled} onChange={(event) => { const enabled = event.target.checked; onChange((current) => ({ ...current, enabled })); }} className="mt-1 size-4 accent-dark" />
        <span><span className="block font-semibold">Este producto tiene variantes</span><span className="block text-sm text-muted-foreground">Talles, largos, colores u otras opciones con precio y stock propios.</span></span>
      </label>

      {!draft.enabled ? (
        product.hasVariants ? <p role="status" className="border-l-2 border-champagne pl-4 text-sm leading-6">Al guardar, el producto pasa a venderse como uno solo, con el precio base y {units(product.totalStock)} en total. Las características quedan guardadas por si las volvés a activar.</p> : null
      ) : (
        <>
          <VariantOptionsEditor draft={draft} images={product.images} onChange={onChange} />
          <div className="grid gap-5">
            <h3 className="font-semibold">Combinaciones{draft.variants.length ? ` (${draft.variants.length})` : ""}</h3>
            <MissingCombinations draft={draft} basePrice={basePrice} onChange={onChange} />
            {draft.variants.length ? (
              <>
                {summary.pool > 0 ? (
                  <p role="status" className={cn("border-l-2 pl-4 text-sm leading-6", exceeded ? "border-destructive text-destructive" : "border-champagne")}>
                    {exceeded
                      ? `Estás asignando ${units(summary.added)} y sólo hay ${summary.pool} sin asignar.`
                      : summary.remaining
                        ? `Quedan ${units(summary.remaining)} sin asignar de ${summary.pool}. No se venden hasta que las repartas en la columna Stock.`
                        : "Repartiste todas las unidades del producto."}
                  </p>
                ) : null}
                <VariantTable draft={draft} images={product.images} onChange={onChange} />
                {summary.needsReason ? (
                  <Field>
                    <FieldLabel htmlFor={reasonId}>Motivo del cambio de stock</FieldLabel>
                    <Input id={reasonId} value={draft.stockReason} maxLength={500} placeholder="Ej.: ingreso de mercadería" onChange={(event) => { const stockReason = event.target.value; onChange((current) => ({ ...current, stockReason })); }} />
                    <FieldDescription>Queda en el historial de Inventario.</FieldDescription>
                  </Field>
                ) : null}
              </>
            ) : null}
          </div>
          {draft.variants.length ? (
            <details className="border-t border-border pt-2">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">Vista previa del selector en la tienda</summary>
              <div className="mt-3 border border-border"><StorePreview draft={draft} product={product} /></div>
            </details>
          ) : null}
        </>
      )}
    </div>
  );
}

export { VariantEditor };
