"use client";

import { useId } from "react";

import { Swatch } from "@/components/catalog/swatch";
import { cn } from "@/lib/utils";
import {
  formatUyu,
  offeredValues,
  priceForSelection,
  valueState,
  type Product,
  type ProductOption,
  type ValueState,
  type VariantSelection,
} from "@/modules/catalog";

type SelectableProduct = Pick<Product, "hasVariants" | "options" | "variants" | "priceMinor" | "compareAtPriceMinor">;

type OptionSelectorProps = {
  product: SelectableProduct;
  option: ProductOption;
  selection: VariantSelection;
  onSelect: (optionId: string, valueId: string) => void;
  /** Falta elegir esta característica y se intentó continuar. */
  invalid?: boolean;
  /** Enlace a la guía correspondiente, junto al título. */
  guide?: React.ReactNode;
  /** Consulta contextual, debajo de los valores. */
  children?: React.ReactNode;
};

const stateText: Record<ValueState, string> = {
  available: "",
  "out-of-stock": "agotado",
  "on-request": "a consultar",
  unavailable: "no disponible con el resto de tu selección",
};

function optionPrompt(option: Pick<ProductOption, "kind" | "name">) {
  if (option.kind === "RING_SIZE") return "Seleccioná tu talle";
  if (option.kind === "LENGTH") return "Seleccioná el largo";
  return `Seleccioná ${option.name.toLocaleLowerCase("es")}`;
}

const focusRing = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring";

/** Trazo diagonal: agotado se distingue por forma y no sólo por color. */
function Strike() {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full text-foreground/45" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="16" y1="84" x2="84" y2="16" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function OptionSelector({ product, option, selection, onSelect, invalid = false, guide, children }: OptionSelectorProps) {
  const id = useId();
  const values = offeredValues(product, option);
  const selected = values.find((value) => value.id === selection[option.id]);
  const states = values.map((value) => valueState(product, selection, option.id, value.id));
  const prices = values.map((value) => priceForSelection(product, { ...selection, [option.id]: value.id }));
  const showPrices = option.kind === "LENGTH" && new Set(prices.map((price) => price.fromMinor)).size > 1;
  const isColor = option.kind === "COLOR";

  return (
    <fieldset aria-describedby={invalid ? `${id}-error` : undefined} data-option={option.id} className="min-w-0 scroll-mt-28">
      <legend className="float-left text-sm">
        {selected ? <><span className="text-muted-foreground">{option.name}</span> <span aria-live="polite">{selected.label}</span></> : optionPrompt(option)}
      </legend>
      {guide ? <div className="float-right -my-2.5">{guide}</div> : null}
      <div className={cn("clear-both flex flex-wrap pt-4", isColor ? "gap-4" : "gap-2.5")}>
        {values.map((value, index) => {
          const state = states[index];
          const checked = selected?.id === value.id;
          return (
            <label key={value.id} className="relative block cursor-pointer" title={isColor ? value.label : undefined}>
              <input
                type="radio"
                name={`${id}-${option.id}`}
                value={value.id}
                checked={checked}
                onChange={() => onSelect(option.id, value.id)}
                aria-label={[value.label, stateText[state]].filter(Boolean).join(", ")}
                className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "relative grid place-items-center text-sm tabular-nums transition-[border-color,box-shadow,opacity] duration-200",
                  focusRing,
                  isColor && "size-11 rounded-full",
                  option.kind === "RING_SIZE" && "h-13 min-w-13 rounded-full border px-2",
                  !isColor && option.kind !== "RING_SIZE" && "min-h-13 min-w-20 border px-4 py-2",
                  !isColor && (checked ? "border-dark shadow-[inset_0_0_0_2px_var(--background),inset_0_0_0_3px_var(--champagne)]" : "border-input hover:border-dark"),
                  isColor && (checked ? "shadow-[0_0_0_3px_var(--background),0_0_0_4px_var(--dark)]" : "hover:shadow-[0_0_0_3px_var(--background),0_0_0_4px_var(--input)]"),
                  !isColor && state === "on-request" && !checked && "border-dashed border-muted-foreground",
                  (state === "out-of-stock" || state === "unavailable") && !checked && "text-muted-foreground",
                  state === "unavailable" && !checked && "opacity-45",
                )}
              >
                {isColor ? <Swatch colorHex={value.colorHex} swatchSrc={value.swatchSrc} className={cn("size-full", state === "out-of-stock" && "opacity-55")} /> : null}
                {isColor ? null : <span>{value.label}</span>}
                {showPrices ? <span className="text-xs text-muted-foreground">{prices[index].varies ? "Desde " : ""}{formatUyu(prices[index].fromMinor)}</span> : null}
                {state === "out-of-stock" ? <Strike /> : null}
              </span>
            </label>
          );
        })}
      </div>
      {!isColor && (states.includes("out-of-stock") || states.includes("on-request")) ? (
        <p className="mt-3 flex gap-5 text-xs text-muted-foreground" aria-hidden="true">
          {states.includes("out-of-stock") ? <span className="flex items-center gap-2"><span className="relative size-4 rounded-full border border-input"><Strike /></span>Agotado</span> : null}
          {states.includes("on-request") ? <span className="flex items-center gap-2"><span className="size-4 rounded-full border border-dashed border-muted-foreground" />A consultar</span> : null}
        </p>
      ) : null}
      {invalid ? <p id={`${id}-error`} role="alert" className="mt-3 text-sm text-destructive">{optionPrompt(option)} para continuar.</p> : null}
      {children}
    </fieldset>
  );
}

export { OptionSelector, optionPrompt };
