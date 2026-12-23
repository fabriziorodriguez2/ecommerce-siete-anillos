"use client";

import { startTransition, useActionState } from "react";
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
  settings: { whatsappPhone: string; whatsappIntro: string; announcementEnabled: boolean; announcementText: string | null; announcementHref: string | null } | null;
};

const initialState: PersistenceActionState = {};

function BusinessSettingsForm({ settings }: BusinessSettingsFormProps) {
  const [state, formAction, pending] = useActionState(updateStoreSettingsAction, initialState);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        title="Configuración del negocio"
        description="El WhatsApp de las consultas y pedidos, y el anuncio que encabeza la tienda."
      />

      <form onSubmit={(event) => { event.preventDefault(); const formData = new FormData(event.currentTarget); startTransition(() => formAction(formData)); }} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="grid gap-6">
        <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="text-lg font-bold tracking-[-0.025em]">WhatsApp</h2>
          <p className="mt-1 text-sm text-muted-foreground">Los cambios se aplican a los pedidos nuevos.</p>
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
              <FieldDescription>Encabeza el mensaje de pedido. Los productos, características, precios y total se agregan solos.</FieldDescription>
            </Field>
          </div>
        </section>
        <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="text-lg font-bold tracking-[-0.025em]">Barra de anuncios</h2>
          <p className="mt-1 text-sm text-muted-foreground">Una línea en la parte superior de la tienda.</p>
          <div className="mt-5 grid gap-5">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" name="announcementEnabled" defaultChecked={settings?.announcementEnabled} className="size-4 accent-dark" /> Mostrar el anuncio
            </label>
            <Field>
              <FieldLabel htmlFor="announcement-text">Texto</FieldLabel>
              <Input id="announcement-text" name="announcementText" maxLength={160} defaultValue={settings?.announcementText ?? ""} placeholder="Ej.: Envíos a todo Uruguay" />
            </Field>
            <Field>
              <FieldLabel htmlFor="announcement-href">Enlace</FieldLabel>
              <Input id="announcement-href" name="announcementHref" maxLength={300} defaultValue={settings?.announcementHref ?? ""} placeholder="/envios" />
              <FieldDescription>Opcional: una página de la tienda o una dirección https.</FieldDescription>
            </Field>
          </div>
        </section>
        </div>

        <aside className="grid gap-5 xl:sticky xl:top-28">
          <section className="rounded-panel border border-champagne/35 bg-champagne-soft/70 p-5">
            <div className="flex gap-3 text-sm leading-6 text-dark">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>Verificá el número con el negocio antes de habilitar consultas reales.</p>
            </div>
          </section>
          {state.error ? <p role="alert" className="rounded-panel bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p> : null}
          {state.saved && !pending ? <p role="status" className="border-l-2 border-success pl-3 text-sm text-success">Configuración guardada.</p> : null}
          <Button type="submit" size="lg" disabled={pending}>
            <Save aria-hidden="true" /> {pending ? "Guardando…" : "Guardar configuración"}
          </Button>
        </aside>
      </form>
    </div>
  );
}

export { BusinessSettingsForm };
