"use client";

import { Minus, Plus } from "lucide-react";

type QuantitySelectorProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
};

const stepButton = "grid size-11 cursor-pointer place-items-center transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-offset-[-3px]";

function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "Cantidad",
}: QuantitySelectorProps) {
  return (
    <div className="inline-flex items-center rounded-control border border-input">
      <button type="button" className={stepButton} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Disminuir ${label.toLowerCase()}`}>
        <Minus className="size-4 stroke-[1.4]" aria-hidden="true" />
      </button>
      <output className="min-w-8 text-center text-sm tabular-nums" aria-live="polite">
        <span className="sr-only">{label}: </span>
        {value}
      </output>
      <button type="button" className={stepButton} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Aumentar ${label.toLowerCase()}`}>
        <Plus className="size-4 stroke-[1.4]" aria-hidden="true" />
      </button>
    </div>
  );
}

export { QuantitySelector };
