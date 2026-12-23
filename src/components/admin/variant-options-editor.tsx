"use client";

import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Plus, Trash2, X } from "lucide-react";

import { Swatch } from "@/components/catalog/swatch";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminProductImage } from "@/modules/admin";
import {
  addOption,
  addValues,
  moveItem,
  removeOption,
  removeValue,
  sortVariants,
  updateValue,
  type DraftOption,
  type VariantDraft,
} from "@/modules/admin/variant-draft";
import type { ProductOptionKind } from "@/modules/catalog";

type Change = (update: (draft: VariantDraft) => VariantDraft) => void;

const presets: { label: string; kind: ProductOptionKind; name: string }[] = [
  { label: "Talle de anillo", kind: "RING_SIZE", name: "Talle" },
  { label: "Largo", kind: "LENGTH", name: "Largo" },
  { label: "Color de piedra", kind: "COLOR", name: "Piedra" },
  { label: "Material", kind: "CUSTOM", name: "Material" },
  { label: "Terminación", kind: "CUSTOM", name: "Terminación" },
  { label: "Otra", kind: "CUSTOM", name: "" },
];

const kindHelp: Record<ProductOptionKind, string> = {
  RING_SIZE: "Se muestra con la guía de talles y la consulta por otra medida.",
  LENGTH: "Se muestra con la guía de largos y la consulta por otro largo.",
  COLOR: "Se muestra como muestras de color.",
  CUSTOM: "Se muestra como una lista de opciones.",
};

const valuePlaceholder: Record<ProductOptionKind, string> = {
  RING_SIZE: "12, 14, 16, 18",
  LENGTH: "40 cm, 45 cm, 50 cm",
  COLOR: "Verde esmeralda, Azul",
  CUSTOM: "Pulida, Satinada",
};

const iconButton = "grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 pointer-coarse:size-11";

function ValueAdder({ option, onChange }: { option: DraftOption; onChange: Change }) {
  const [text, setText] = useState("");
  const id = `add-value-${option.id}`;

  function submit() {
    onChange((draft) => sortVariants(addValues(draft, option.id, text)));
    setText("");
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field className="min-w-52 flex-1">
        <FieldLabel htmlFor={id}>Agregar valores</FieldLabel>
        <Input
          id={id}
          value={text}
          placeholder={valuePlaceholder[option.kind]}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Enter agrega el valor en lugar de enviar toda la ficha.
            event.preventDefault();
            submit();
          }}
        />
      </Field>
      <Button type="button" variant="outline" className="h-12" disabled={!text.trim()} onClick={submit}>Agregar</Button>
    </div>
  );
}

function ColorValue({ option, value, images, onChange }: { option: DraftOption; value: DraftOption["values"][number]; images: AdminProductImage[]; onChange: Change }) {
  const texture = images.find((image) => image.id === value.swatchImageId);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative block size-11 shrink-0 cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
        <Swatch colorHex={value.colorHex ?? undefined} swatchSrc={texture?.src} className="size-full" />
        <input
          type="color"
          value={value.colorHex ?? "#8a8a8a"}
          onChange={(event) => onChange((draft) => updateValue(draft, option.id, value.id, { colorHex: event.target.value }))}
          aria-label={`Color de ${value.label}`}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      {images.length ? (
        <select
          value={value.swatchImageId ?? ""}
          onChange={(event) => onChange((draft) => updateValue(draft, option.id, value.id, { swatchImageId: event.target.value || null }))}
          aria-label={`Muestra de ${value.label}`}
          className="h-11 rounded-control border border-input bg-surface px-2 text-sm"
        >
          <option value="">Color liso</option>
          {images.map((image, index) => <option key={image.id} value={image.id}>Textura: foto {index + 1}</option>)}
        </select>
      ) : null}
    </div>
  );
}

function OptionCard({ option, index, count, images, onChange }: { option: DraftOption; index: number; count: number; images: AdminProductImage[]; onChange: Change }) {
  const label = option.name || "característica";
  const moveOption = (offset: -1 | 1) => onChange((draft) => sortVariants({ ...draft, options: moveItem(draft.options, index, offset) }));
  const moveValue = (valueIndex: number, offset: -1 | 1) =>
    onChange((draft) => sortVariants({ ...draft, options: draft.options.map((item) => (item.id === option.id ? { ...item, values: moveItem(item.values, valueIndex, offset) } : item)) }));

  return (
    <fieldset className="border-t border-border py-6">
      <legend className="sr-only">Característica {label}</legend>
      <div className="flex items-end gap-2">
        <Field className="min-w-0 flex-1">
          <FieldLabel htmlFor={`option-${option.id}`}>Nombre de la característica</FieldLabel>
          <Input
            id={`option-${option.id}`}
            value={option.name}
            maxLength={60}
            placeholder="Ej.: Baño"
            onChange={(event) => onChange((draft) => ({ ...draft, options: draft.options.map((item) => (item.id === option.id ? { ...item, name: event.target.value } : item)) }))}
          />
        </Field>
        <button type="button" className={iconButton} disabled={index === 0} aria-label={`Subir ${label}`} onClick={() => moveOption(-1)}><ArrowUp className="size-4" /></button>
        <button type="button" className={iconButton} disabled={index === count - 1} aria-label={`Bajar ${label}`} onClick={() => moveOption(1)}><ArrowDown className="size-4" /></button>
        <button type="button" className={iconButton} aria-label={`Quitar la característica ${label}`} onClick={() => onChange((draft) => removeOption(draft, option.id))}><Trash2 className="size-4" /></button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{kindHelp[option.kind]}</p>
      {option.values.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {option.values.map((value, valueIndex) => (
            <li key={value.id} className="flex flex-wrap items-center gap-1 border border-border bg-background p-1.5">
              {option.kind === "COLOR" ? <ColorValue option={option} value={value} images={images} onChange={onChange} /> : null}
              <input
                value={value.label}
                maxLength={60}
                aria-label={`Valor ${valueIndex + 1} de ${label}`}
                onChange={(event) => onChange((draft) => updateValue(draft, option.id, value.id, { label: event.target.value }))}
                className="h-11 rounded-control border border-transparent bg-transparent px-2 text-base hover:border-input focus-visible:border-ring focus-visible:outline-none md:text-sm"
                style={{ width: `${Math.max(value.label.length + 3, option.kind === "COLOR" ? 16 : 5)}ch` }}
              />
              <button type="button" className={iconButton} disabled={valueIndex === 0} aria-label={`Mover ${value.label} antes`} onClick={() => moveValue(valueIndex, -1)}><ArrowLeft className="size-3.5" /></button>
              <button type="button" className={iconButton} disabled={valueIndex === option.values.length - 1} aria-label={`Mover ${value.label} después`} onClick={() => moveValue(valueIndex, 1)}><ArrowRight className="size-3.5" /></button>
              <button type="button" className={iconButton} aria-label={`Quitar ${value.label}`} onClick={() => onChange((draft) => removeValue(draft, option.id, value.id))}><X className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4"><ValueAdder option={option} onChange={onChange} /></div>
    </fieldset>
  );
}

function VariantOptionsEditor({ draft, images, onChange }: { draft: VariantDraft; images: AdminProductImage[]; onChange: Change }) {
  const available = presets.filter((preset) => !preset.name || !draft.options.some((option) => option.name.toLocaleLowerCase("es") === preset.name.toLocaleLowerCase("es")));
  return (
    <div>
      {draft.options.map((option, index) => (
        <OptionCard key={option.id} option={option} index={index} count={draft.options.length} images={images} onChange={onChange} />
      ))}
      {draft.options.length < 5 ? (
        <div className="border-t border-border pt-5" role="group" aria-label="Agregar una característica">
          <p className="text-sm font-semibold">{draft.options.length ? "Agregar otra característica" : "¿Qué puede elegir quien compra?"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {available.map((preset) => (
              <Button key={preset.label} type="button" size="sm" variant="outline" onClick={() => onChange((current) => addOption(current, preset.kind, preset.name))}>
                <Plus aria-hidden="true" /> {preset.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { VariantOptionsEditor };
