"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { ChevronDown, Copy, ImageOff, Trash2 } from "lucide-react";

import { Swatch } from "@/components/catalog/swatch";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AdminProductImage } from "@/modules/admin";
import {
  duplicateVariant,
  missingCombinations,
  updateVariants,
  variantTitle,
  type DraftVariant,
  type VariantDraft,
} from "@/modules/admin/variant-draft";

type Change = (update: (draft: VariantDraft) => VariantDraft) => void;
type State = "STOCK" | "ON_REQUEST" | "HIDDEN";

const stateLabels: Record<State, string> = { STOCK: "A la venta", ON_REQUEST: "A consultar", HIDDEN: "Oculta" };
const cellInput = "h-11 w-full min-w-0 rounded-control border border-input bg-surface px-2.5 text-base tabular-nums hover:border-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20 md:text-sm";

const stateOf = (variant: DraftVariant): State => (variant.isActive ? variant.availability : "HIDDEN");
// Ocultar conserva la modalidad para cuando se vuelva a publicar.
const stateChanges = (state: State): Partial<DraftVariant> => (state === "HIDDEN" ? { isActive: false } : { isActive: true, availability: state });

function StateSelect({ value, onChange, label, placeholder }: { value: State | ""; onChange: (state: State) => void; label: string; placeholder?: string }) {
  return (
    <select value={value} aria-label={label} onChange={(event) => { if (event.target.value) onChange(event.target.value as State); }} className={cellInput}>
      {placeholder ? <option value="">{placeholder}</option> : null}
      {Object.entries(stateLabels).map(([state, text]) => <option key={state} value={state}>{text}</option>)}
    </select>
  );
}

/** Elige las fotos de una o varias combinaciones a la vez. */
function PhotoPicker({ variants, images, onChange, label }: { variants: DraftVariant[]; images: AdminProductImage[]; onChange: Change; label: string }) {
  if (!images.length) return <p className="text-sm text-muted-foreground">Cargá fotografías del producto para poder asignarlas.</p>;
  return (
    <fieldset>
      <legend className="text-sm font-semibold">Fotografías de {label}</legend>
      <p className="mt-1 text-sm text-muted-foreground">Al elegir esta combinación en la tienda se muestran primero.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((image, index) => {
          const checked = variants.every((variant) => variant.imageIds.includes(image.id));
          return (
            <label key={image.id} className={cn("relative block size-18 cursor-pointer overflow-hidden border-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring", checked ? "border-dark" : "border-transparent opacity-55 hover:opacity-100")}>
              <input
                type="checkbox"
                checked={checked}
                aria-label={`Foto ${index + 1}`}
                className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
                onChange={(event) => {
                  const add = event.target.checked;
                  const ids = new Set(variants.map((variant) => variant.id));
                  onChange((draft) => ({
                    ...draft,
                    variants: draft.variants.map((variant) => {
                      if (!ids.has(variant.id)) return variant;
                      const rest = variant.imageIds.filter((id) => id !== image.id);
                      return { ...variant, imageIds: add ? [...rest, image.id] : rest };
                    }),
                  }));
                }}
              />
              <Image src={image.src} alt="" fill sizes="72px" className="object-cover" />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function BulkEditor({ draft, selected, images, onChange, onDone }: { draft: VariantDraft; selected: DraftVariant[]; images: AdminProductImage[]; onChange: Change; onDone: () => void }) {
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const ids = new Set(selected.map((variant) => variant.id));
  const count = selected.length === 1 ? variantTitle(draft, selected[0]) : `${selected.length} combinaciones`;
  return (
    <div className="grid gap-5 border border-dark bg-surface p-4 sm:p-5" role="group" aria-label="Editar combinaciones seleccionadas">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold" aria-live="polite">{selected.length} {selected.length === 1 ? "seleccionada" : "seleccionadas"}</p>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>Listo</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="bulk-price">Precio</FieldLabel>
          <div className="flex gap-2">
            <Input id="bulk-price" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} className="h-11 px-2.5" />
            <Button type="button" variant="outline" className="px-3" disabled={!price.trim()} onClick={() => { onChange((current) => updateVariants(current, ids, { price: price.trim() })); setPrice(""); }}>Aplicar<span className="sr-only"> precio</span></Button>
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="bulk-stock">Stock de cada una</FieldLabel>
          <div className="flex gap-2">
            <Input id="bulk-stock" inputMode="numeric" value={stock} onChange={(event) => setStock(event.target.value)} className="h-11 px-2.5" />
            <Button type="button" variant="outline" className="px-3" disabled={!/^\d+$/.test(stock.trim())} onClick={() => { onChange((current) => updateVariants(current, ids, { stock: stock.trim() })); setStock(""); }}>Aplicar<span className="sr-only"> stock</span></Button>
          </div>
        </Field>
        <Field>
          <span className="text-sm font-semibold">Estado</span>
          <StateSelect value="" placeholder="Cambiar a…" label="Estado de las seleccionadas" onChange={(state) => onChange((current) => updateVariants(current, ids, stateChanges(state)))} />
        </Field>
      </div>
      <PhotoPicker variants={selected} images={images} onChange={onChange} label={count} />
    </div>
  );
}

function VariantTable({ draft, images, onChange }: { draft: VariantDraft; images: AdminProductImage[]; onChange: Change }) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = draft.variants.filter((variant) => selectedIds.has(variant.id));
  const canDuplicate = missingCombinations(draft).length > 0;
  const allSelected = selected.length === draft.variants.length;

  function toggle(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const labelFor = (variant: DraftVariant, optionId: string) => draft.options.find((option) => option.id === optionId)?.values.find((value) => value.id === variant.values[optionId]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Seleccionar combinaciones">
        <span className="mr-1 text-sm text-muted-foreground">Seleccionar</span>
        <button type="button" className="min-h-11 px-2 text-sm underline underline-offset-4" onClick={() => setSelectedIds(allSelected ? new Set() : new Set(draft.variants.map((variant) => variant.id)))}>{allSelected ? "Ninguna" : "Todas"}</button>
        {draft.options.length > 1 ? draft.options.flatMap((option) => option.values.map((value) => (
          <button
            key={value.id}
            type="button"
            aria-label={`Seleccionar ${option.name} ${value.label}`}
            onClick={() => setSelectedIds(new Set(draft.variants.filter((variant) => variant.values[option.id] === value.id).map((variant) => variant.id)))}
            className="inline-flex min-h-9 items-center gap-2 border border-border px-2.5 text-sm hover:border-dark pointer-coarse:min-h-11"
          >
            {option.kind === "COLOR" ? <Swatch colorHex={value.colorHex ?? undefined} className="size-3.5" /> : null}{value.label}
          </button>
        ))) : null}
      </div>
      {selected.length ? <BulkEditor draft={draft} selected={selected} images={images} onChange={onChange} onDone={() => setSelectedIds(new Set())} /> : null}

      {/* En móvil cada fila se lee como una ficha; en escritorio es una tabla. */}
      <div className="md:overflow-x-auto">
        <table className="block w-full text-left text-sm md:table md:min-w-[44rem]">
          <thead className="hidden border-b border-foreground/25 text-xs text-muted-foreground md:table-header-group">
            <tr>
              <th className="w-10 py-2"><span className="sr-only">Seleccionar</span></th>
              {draft.options.map((option) => <th key={option.id} className="px-2 py-2 font-semibold">{option.name || "—"}</th>)}
              <th className="w-28 px-2 py-2 font-semibold">Precio</th>
              <th className="w-22 px-2 py-2 font-semibold">Stock</th>
              <th className="w-32 px-2 py-2 font-semibold">SKU</th>
              <th className="w-34 px-2 py-2 font-semibold">Estado</th>
              <th className="w-12 py-2"><span className="sr-only">Más opciones</span></th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {draft.variants.map((variant) => {
              const title = variantTitle(draft, variant);
              const ids = new Set([variant.id]);
              const set = (changes: Partial<DraftVariant>) => onChange((current) => updateVariants(current, ids, changes));
              const open = openId === variant.id;
              const thumbnail = images.find((image) => variant.imageIds.includes(image.id));
              return (
                <Fragment key={variant.id}>
                  <tr className={cn("grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border py-4 md:table-row md:py-0", !variant.isActive && "text-muted-foreground")}>
                    <td className="col-span-2 flex items-center gap-3 md:table-cell md:py-2">
                      <label className="grid size-11 cursor-pointer place-items-center md:size-9">
                        <input type="checkbox" checked={selectedIds.has(variant.id)} onChange={() => toggle(variant.id)} aria-label={`Seleccionar ${title}`} className="size-4 accent-dark" />
                      </label>
                      <span className="font-semibold md:hidden">{title}</span>
                    </td>
                    {draft.options.map((option, index) => {
                      const value = labelFor(variant, option.id);
                      return (
                        <td key={option.id} className="hidden px-2 py-2 md:table-cell">
                          <span className={cn("flex items-center gap-2", index === 0 && "font-semibold")}>
                            {option.kind === "COLOR" ? <Swatch colorHex={value?.colorHex ?? undefined} className="size-4 shrink-0" /> : null}
                            {value?.label ?? "—"}
                          </span>
                        </td>
                      );
                    })}
                    <td className="md:px-2 md:py-2"><span className="text-xs text-muted-foreground md:hidden">Precio</span><input inputMode="decimal" value={variant.price} onChange={(event) => set({ price: event.target.value })} aria-label={`Precio de ${title}`} className={cellInput} /></td>
                    <td className="md:px-2 md:py-2"><span className="text-xs text-muted-foreground md:hidden">Stock</span><input inputMode="numeric" value={variant.stock} onChange={(event) => set({ stock: event.target.value })} aria-label={`Stock de ${title}`} className={cellInput} /></td>
                    <td className="md:px-2 md:py-2"><span className="text-xs text-muted-foreground md:hidden">SKU</span><input value={variant.sku} maxLength={64} onChange={(event) => set({ sku: event.target.value })} aria-label={`SKU de ${title}`} placeholder="Opcional" className={cellInput} /></td>
                    <td className="md:px-2 md:py-2"><span className="text-xs text-muted-foreground md:hidden">Estado</span><StateSelect value={stateOf(variant)} label={`Estado de ${title}`} onChange={(state) => set(stateChanges(state))} /></td>
                    <td className="col-span-2 md:table-cell md:py-2">
                      <button type="button" aria-expanded={open} aria-label={`Más opciones de ${title}`} onClick={() => setOpenId(open ? null : variant.id)} className="flex min-h-11 items-center gap-2 text-sm hover:underline md:min-w-11 md:justify-center">
                        <span className="md:hidden">Fotos y más opciones</span><ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  {open ? (
                    <tr className="block md:table-row">
                      <td colSpan={draft.options.length + 6} className="block bg-muted p-4 md:table-cell sm:p-5">
                        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_14rem]">
                          <PhotoPicker variants={[variant]} images={images} onChange={onChange} label={title} />
                          <div className="grid content-start gap-3">
                            <Field>
                              <FieldLabel htmlFor={`compare-${variant.id}`}>Precio anterior</FieldLabel>
                              <Input id={`compare-${variant.id}`} inputMode="decimal" placeholder="Opcional" value={variant.compareAt} onChange={(event) => set({ compareAt: event.target.value })} className="h-11" />
                            </Field>
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" size="sm" variant="outline" disabled={!canDuplicate} title={canDuplicate ? undefined : "Ya existen todas las combinaciones"} onClick={() => onChange((current) => duplicateVariant(current, variant.id))}><Copy aria-hidden="true" /> Duplicar</Button>
                              <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={() => onChange((current) => ({ ...current, variants: current.variants.filter((item) => item.id !== variant.id) }))}><Trash2 aria-hidden="true" /> Quitar</Button>
                            </div>
                          </div>
                          {!thumbnail && images.length ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><ImageOff className="size-4" aria-hidden="true" /> Sin fotos propias: se muestran las generales.</p> : null}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export { VariantTable };
