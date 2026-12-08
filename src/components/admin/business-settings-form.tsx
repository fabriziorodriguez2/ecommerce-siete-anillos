"use client";

import { useActionState } from "react";
import { Info, Save } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  updateStoreSettingsAction,
  type PersistenceActionState,
} from "@/modules/persistence/actions";

type BusinessSettingsFormProps = {
  settings: { whatsappPhone: string; whatsappIntro: string } | null;
};

const initialState: PersistenceActionState = {};

function BusinessSettingsForm({ settings }: BusinessSettingsFormProps) {
  const [state, formAction, pending] = useActionState(updateStoreSettingsAction, initialState);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        eyebrow="Preferencias"
        title="Configuración del negocio"
        description="Configurá el destino y el texto base utilizado por las solicitudes públicas."
      />

      <form action={formAction} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="text-lg font-bold tracking-[-0.025em]">WhatsApp</h2>
          <p className="mt-1 text-sm text-muted-foreground">Los cambios se aplican a solicitudes nuevas; cada solicitud conserva su snapshot.</p>
          <div className="mt-5 grid gap-5">
            <Field>
              <FieldLabel htmlFor="whatsapp-phone">Número internacional</FieldLabel>
              <Input
                id="whatsapp-phone"
                name="whatsappPhone"
                inputMode="numeric"
                defaultValue={settings?.whatsappPhone ?? ""}
                placeholder="598…"
                className="rounded-panel"
                required
              />
              <FieldDescription>Sólo dígitos, con código de país y sin el signo +.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="whatsapp-intro">Texto introductorio</FieldLabel>
              <textarea
                id="whatsapp-intro"
                name="whatsappIntro"
                rows={5}
                defaultValue={settings?.whatsappIntro ?? ""}
                className="w-full rounded-panel border border-input bg-surface px-4 py-3 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20"
                required
              />
              <FieldDescription>La referencia, los ítems y el total se calcularán en el servidor.</FieldDescription>
            </Field>
          </div>
        </section>

        <aside className="grid gap-5 xl:sticky xl:top-28">
          <section className="rounded-panel border border-champagne/35 bg-champagne-soft/70 p-5">
            <div className="flex gap-3 text-sm leading-6 text-dark">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>Verificá el número con el negocio antes de habilitar consultas reales.</p>
            </div>
          </section>
          {state.error ? <p role="alert" className="rounded-panel bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p> : null}
          <Button type="submit" size="lg" disabled={pending}>
            <Save aria-hidden="true" /> {pending ? "Guardando…" : "Guardar configuración"}
          </Button>
        </aside>
      </form>
    </div>
  );
}

export { BusinessSettingsForm };
