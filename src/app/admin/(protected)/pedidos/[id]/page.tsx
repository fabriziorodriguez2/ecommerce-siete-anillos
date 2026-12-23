import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Info, MessageCircle, PackageCheck, XCircle } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PersistentActionDialog } from "@/components/admin/persistent-action-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatAdminDateTime } from "@/modules/admin";
import { formatUyu, multiplyMinor } from "@/modules/catalog";
import { getAdminOrder } from "@/modules/persistence/admin-queries";
import { cancelOrderAction, completeOrderAction, confirmOrderAction } from "@/modules/persistence/actions";

type OrderDetailPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export const metadata: Metadata = { title: "Detalle del pedido" };

function ReasonField({ id }: { id: string }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Motivo o nota operativa</FieldLabel>
      <Input id={id} name="reason" placeholder="Motivo obligatorio" className="rounded-panel" required />
    </Field>
  );
}

export default async function AdminOrderDetailPage({ params, searchParams }: OrderDetailPageProps) {
  const { id } = await params;
  const errorCode = (await searchParams).error;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Button variant="ghost" size="sm" className="w-fit" asChild><Link href="/admin/pedidos">Volver a pedidos</Link></Button>
      <AdminPageHeader
        title={order.publicNumber}
        description={`Creado ${formatAdminDateTime(order.createdAt)} · ${order.contactLabel}`}
        action={<StatusBadge status={order.status} className="px-3 py-2" />}
      />
      {errorCode ? <p role="alert" className="rounded-panel bg-destructive/10 p-4 text-sm text-destructive">{errorCode === "stock" ? "No hay stock suficiente. La orden y el inventario no cambiaron." : errorCode === "variant" ? "Una de las opciones pedidas ya no existe o cambió. La orden y el inventario no cambiaron: coordiná el cambio con la persona y cancelá esta solicitud." : errorCode === "transition" ? "La orden cambió de estado y esa acción ya no está permitida." : "No se pudo completar la operación."}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="grid gap-6">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold tracking-[-0.025em]">Productos</h2>
            <div className="mt-5 divide-y divide-border">
              {order.items.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_auto] gap-4 py-4 first:pt-0 last:pb-0">
                  <div><p className="font-bold">{item.nameSnapshot}</p>
                    {item.options.length ? <dl className="mt-1 text-sm">{item.options.map((option) => <div key={option.name} className="flex gap-1.5"><dt className="text-muted-foreground">{option.name}:</dt><dd>{option.value}</dd></div>)}</dl> : null}
                    <p className="mt-1 text-xs text-muted-foreground">SKU {item.sku}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} × {formatUyu(item.unitPriceMinor)}</p></div>
                  <p className="font-semibold tabular-nums">{formatUyu(multiplyMinor(item.unitPriceMinor, item.quantity))}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold tracking-[-0.025em]">Historial</h2>
            <ol className="mt-5 grid gap-5">
              {order.events.map((event, index) => (
                <li key={event.id} className="grid grid-cols-[1.25rem_1fr] gap-3">
                  <div className="flex flex-col items-center">
                    {index === order.events.length - 1 ? <CheckCircle2 className="size-5 text-success" aria-hidden="true" /> : <Circle className="size-5 text-champagne" aria-hidden="true" />}
                    {index < order.events.length - 1 ? <span className="mt-1 h-full w-px bg-border" /> : null}
                  </div>
                  <div className="pb-2"><p className="font-bold">{event.label}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{event.detail}</p><p className="mt-1 text-xs text-muted-foreground">{formatAdminDateTime(event.occurredAt)}</p></div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="grid gap-5 xl:sticky xl:top-28">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <h2 className="text-lg font-bold tracking-[-0.025em]">Contacto</h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div><dt className="text-muted-foreground">Nombre</dt><dd className="mt-1 font-bold">{order.customerName ?? "No registrado"}</dd></div>
              <div><dt className="text-muted-foreground">Teléfono</dt><dd className="mt-1 font-mono">{order.customerPhone ?? "No registrado"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted-foreground">Dirección</dt><dd className="mt-1 font-bold">{order.customerAddress ?? "No registrada"}</dd></div>
            </dl>
            {order.whatsappContactUrl ? <Button className="mt-4 w-full" variant="outline" asChild><a href={order.whatsappContactUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Abrir WhatsApp</a></Button> : null}
          </section>
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <h2 className="text-lg font-bold tracking-[-0.025em]">Resumen</h2>
            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Ítems</dt><dd className="font-bold">{order.items.reduce((total, item) => total + item.quantity, 0)}</dd></div>
              <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-muted-foreground">Subtotal</dt><dd className="text-lg font-bold tabular-nums">{formatUyu(order.subtotalMinor)}</dd></div>
            </dl>
          </section>

          <section className="rounded-panel border border-champagne/35 bg-champagne-soft/70 p-5">
            <div className="flex gap-3 text-sm leading-6 text-dark"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><p>Confirmar descuenta inventario una sola vez. Cancelar una orden confirmada lo repone una sola vez.</p></div>
          </section>

          {order.status === "AWAITING_CONTACT" ? (
            <PersistentActionDialog action={confirmOrderAction.bind(null, order.id)} triggerLabel="Confirmar orden" title="Confirmar orden" description="Se validará y descontará todo el stock en una transacción idempotente." confirmLabel="Confirmar orden">
              <ReasonField id="confirm-reason" />
            </PersistentActionDialog>
          ) : null}
          {order.status === "CONFIRMED" ? (
            <PersistentActionDialog action={completeOrderAction.bind(null, order.id)} triggerLabel="Marcar completada" title="Completar orden" description="Esta transición no vuelve a modificar el inventario." confirmLabel="Marcar completada">
              <ReasonField id="complete-reason" />
            </PersistentActionDialog>
          ) : null}
          {order.status === "AWAITING_CONTACT" || order.status === "CONFIRMED" ? (
            <PersistentActionDialog action={cancelOrderAction.bind(null, order.id)} triggerLabel="Cancelar orden" title="Cancelar orden" description="Si estaba confirmada, el inventario se repondrá exactamente una vez." confirmLabel="Cancelar orden" triggerVariant="destructive">
              <ReasonField id="cancel-reason" />
            </PersistentActionDialog>
          ) : null}

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {order.status === "CANCELLED" ? <XCircle className="size-4" aria-hidden="true" /> : <PackageCheck className="size-4" aria-hidden="true" />}
            Estado terminal o acción disponible según reglas del dominio.
          </div>
        </aside>
      </div>
    </div>
  );
}
