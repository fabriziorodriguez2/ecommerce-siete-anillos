"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

type QuantitySelectorProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
};

function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "Cantidad",
}: QuantitySelectorProps) {
  return (
    <div className="inline-flex items-center rounded-control border border-border bg-surface p-1 shadow-soft">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 min-h-10"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Disminuir ${label.toLowerCase()}`}
      >
        <Minus aria-hidden="true" />
      </Button>
      <output className="min-w-10 px-2 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        <span className="sr-only">{label}: </span>
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 min-h-10"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`Aumentar ${label.toLowerCase()}`}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}

export { QuantitySelector };
