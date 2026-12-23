"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { parseMillimeters, recommendRingSize, type RingSizeRow } from "@/modules/catalog";

type Measure = "diameter" | "circumference";
const measures: { id: Measure; label: string; example: string }[] = [
  { id: "diameter", label: "Diámetro interior", example: "17,2" },
  { id: "circumference", label: "Circunferencia", example: "54" },
];

function SizeCalculator({ rows, systemName }: { rows: RingSizeRow[]; systemName: string }) {
  const [measure, setMeasure] = useState<Measure>("diameter");
  const [value, setValue] = useState("");
  const hundredths = parseMillimeters(value);
  const result = hundredths === null ? null : recommendRingSize(rows, measure, hundredths);

  return (
    <div className="border border-border p-5 sm:p-7">
      <h3 className="text-title text-2xl">Calculá tu talle</h3>
      <fieldset className="mt-5">
        <legend className="sr-only">Medida que tomaste</legend>
        <div className="grid grid-cols-2 border border-input">
          {measures.map((item) => (
            <label key={item.id} className="relative cursor-pointer">
              <input type="radio" name="size-measure" checked={measure === item.id} onChange={() => setMeasure(item.id)} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
              <span className="grid min-h-11 place-items-center px-2 text-center text-sm peer-checked:bg-dark peer-checked:text-dark-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 grid gap-2 text-sm">
        Medida en milímetros
        <Input inputMode="decimal" autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} placeholder={`Por ejemplo, ${measures.find((item) => item.id === measure)?.example}`} />
      </label>
      <div className="mt-5 min-h-20 border-t border-border pt-4 text-sm leading-6 text-muted-foreground" aria-live="polite">
        {value && hundredths === null ? "Escribí sólo el número en milímetros, por ejemplo 17,2." : null}
        {result?.kind === "out-of-range" ? "Esa medida está fuera de nuestra tabla. Revisá que esté en milímetros o consultanos." : null}
        {result?.kind === "match" ? (
          <>
            <p className="text-title text-3xl text-foreground">Talle {result.row.sizeLabel}</p>
            <p className="mt-1">{systemName}. {result.alternative ? `Tu medida queda entre dos talles: el ${result.alternative.sizeLabel} va a calzar más justo.` : "Es el talle más cercano a tu medida."}</p>
          </>
        ) : null}
        {!value ? "El resultado es orientativo. Ante la duda, consultanos antes de elegir." : null}
      </div>
    </div>
  );
}

export { SizeCalculator };
