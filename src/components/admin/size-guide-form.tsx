"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/native-select";
import { parseMillimeters, type RingSizeRow } from "@/modules/catalog";
import { updateSizeGuideAction, type PersistenceActionState } from "@/modules/persistence/actions";

type SizeGuideFormProps = { guide: { systemName: string; notes: string; isPublished: boolean; rows: RingSizeRow[] } };
type Row = { id: string; size: string; diameter: string; circumference: string };

const initialState: PersistenceActionState = {};
const toText = (hundredths: number) => String(hundredths / 100).replace(".", ",");
const emptyRow = (): Row => ({ id: crypto.randomUUID(), size: "", diameter: "", circumference: "" });

/** Completa la otra medida a partir de la relación geométrica; no supone ningún sistema de talles. */
function withDerived(row: Row, field: "diameter" | "circumference", value: string): Row {
  const measure = parseMillimeters(value);
  if (measure === null) return { ...row, [field]: value };
  return field === "diameter"
    ? { ...row, diameter: value, circumference: toText(Math.round(measure * Math.PI)) }
    : { ...row, circumference: value, diameter: toText(Math.round(measure / Math.PI)) };
}

function SizeGuideForm({ guide }: SizeGuideFormProps) {
  const [state, formAction, pending] = useActionState(updateSizeGuideAction, initialState);
  const [systemName, setSystemName] = useState(guide.systemName);
  const [notes, setNotes] = useState(guide.notes);
  const [isPublished, setIsPublished] = useState(guide.isPublished);
  const [rows, setRows] = useState<Row[]>(() => guide.rows.map((row, index) => ({
    id: `row-${index}`, size: row.sizeLabel, diameter: toText(row.diameterHundredths), circumference: toText(row.circumferenceHundredths),
  })));

  const updateRow = (id: string, update: (row: Row) => Row) => setRows((current) => current.map((row) => (row.id === id ? update(row) : row)));

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("guide", JSON.stringify({
      systemName, notes, isPublished,
      rows: rows.map((row) => ({
        sizeLabel: row.size,
        diameterHundredths: parseMillimeters(row.diameter) ?? 0,
        circumferenceHundredths: parseMillimeters(row.circumference) ?? 0,
      })),
    }));
    startTransition(() => formAction(formData));
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        title="Guía de talles"
        description="Cargá las equivalencias que usa la joyería. Hasta publicarlas, la tienda explica cómo medir y ofrece ayuda por WhatsApp, sin mostrar tabla ni calculadora."
        action={<Button variant="outline" asChild><Link href="/guia-de-talles" target="_blank">Ver en la tienda</Link></Button>}
      />
      <form onSubmit={submit} className="grid max-w-3xl gap-5">
        <section className="border border-border bg-surface p-5 sm:p-7">
          <div className="grid gap-5">
            <Field>
              <FieldLabel htmlFor="guide-system">Sistema de talles</FieldLabel>
              <Input id="guide-system" value={systemName} maxLength={120} placeholder="Ej.: el nombre del anillero que usás en el taller" onChange={(event) => setSystemName(event.target.value)} />
              <FieldDescription>Cada país numera distinto. Confirmalo con tu medidor antes de publicar.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="guide-notes">Aclaración para la tienda</FieldLabel>
              <Textarea id="guide-notes" rows={2} maxLength={500} value={notes} placeholder="Opcional" onChange={(event) => setNotes(event.target.value)} />
            </Field>
          </div>
        </section>
        <section className="border border-border bg-surface p-5 sm:p-7">
          <h2 className="text-lg font-semibold">Equivalencias</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Escribí el talle y una de las dos medidas: la otra se calcula sola.</p>
          {rows.length ? (
            <table className="mt-5 w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground"><tr><th className="pb-2 font-semibold">Talle</th><th className="pb-2 font-semibold">Diámetro interior (mm)</th><th className="pb-2 font-semibold">Circunferencia (mm)</th><th className="w-11"><span className="sr-only">Quitar</span></th></tr></thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id}>
                    <td className="py-1 pr-2"><Input value={row.size} maxLength={20} aria-label={`Talle de la fila ${index + 1}`} onChange={(event) => updateRow(row.id, (current) => ({ ...current, size: event.target.value }))} className="h-11 px-2.5" /></td>
                    <td className="py-1 pr-2"><Input inputMode="decimal" value={row.diameter} aria-label={`Diámetro de la fila ${index + 1}`} onChange={(event) => updateRow(row.id, (current) => withDerived(current, "diameter", event.target.value))} className="h-11 px-2.5" /></td>
                    <td className="py-1 pr-2"><Input inputMode="decimal" value={row.circumference} aria-label={`Circunferencia de la fila ${index + 1}`} onChange={(event) => updateRow(row.id, (current) => withDerived(current, "circumference", event.target.value))} className="h-11 px-2.5" /></td>
                    <td><Button type="button" size="icon" variant="ghost" aria-label={`Quitar la fila ${index + 1}`} onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}><Trash2 /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mt-5 text-sm text-muted-foreground">Todavía no hay talles cargados.</p>}
          <Button type="button" variant="outline" className="mt-4" disabled={rows.length >= 80} onClick={() => setRows((current) => [...current, emptyRow()])}><Plus aria-hidden="true" /> Agregar talle</Button>
        </section>
        <section className="grid gap-5 border border-border bg-surface p-5 sm:p-7">
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input type="checkbox" checked={isPublished} onChange={(event) => setIsPublished(event.target.checked)} className="mt-1 size-4 shrink-0 accent-dark" />
            <span><span className="block font-semibold">Publicar tabla y calculadora</span><span className="block text-sm leading-6 text-muted-foreground">Marcalo sólo cuando hayas verificado cada fila con el anillero de la joyería.</span></span>
          </label>
          {state.error ? <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">{state.error}</p> : null}
          {state.saved && !pending ? <p role="status" className="border-l-2 border-success pl-3 text-sm text-success">Guía guardada.</p> : null}
          <Button type="submit" size="lg" className="w-fit" disabled={pending}>{pending ? "Guardando…" : "Guardar guía"}</Button>
        </section>
      </form>
    </div>
  );
}

export { SizeGuideForm };
