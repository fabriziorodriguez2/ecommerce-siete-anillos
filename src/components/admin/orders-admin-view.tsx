"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, MessageCircle, Search } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminTable,
  AdminTableCell,
  AdminTableContainer,
  AdminTableHead,
  AdminTableHeaderCell,
} from "@/components/admin/admin-table";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminOrder, OrderStatus } from "@/modules/admin";
import { formatAdminDateTime } from "@/modules/admin";
import { formatUyu } from "@/modules/catalog";

const statusOptions: { value: "ALL" | OrderStatus; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: "AWAITING_CONTACT", label: "Contacto no verificado" },
  { value: "CONFIRMED", label: "Confirmados" },
  { value: "COMPLETED", label: "Completados" },
  { value: "CANCELLED", label: "Cancelados" },
];

function OrdersAdminView({ orders }: { orders: AdminOrder[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"ALL" | OrderStatus>("ALL");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return orders.filter(
      (order) =>
        (status === "ALL" || order.status === status) &&
        (!normalized ||
          order.publicNumber.toLocaleLowerCase("es").includes(normalized) ||
          order.contactLabel.toLocaleLowerCase("es").includes(normalized) ||
          order.customerPhone?.includes(normalized)),
    );
  }, [orders, query, status]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        eyebrow="Seguimiento operativo"
        title="Pedidos"
        description="Las solicitudes sin contacto verificado no se consideran ventas ni descuentan stock."
      />

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Resumen por estado">
        {statusOptions.slice(1).map((option) => (
          <button
            type="button"
            key={option.value}
            onClick={() => setStatus(option.value)}
            className={`min-h-24 rounded-panel border p-4 text-left shadow-soft transition-colors ${status === option.value ? "border-dark bg-dark text-dark-foreground" : "border-border bg-surface hover:border-champagne"}`}
            aria-pressed={status === option.value}
          >
            <span className={`block text-2xl font-bold tabular-nums ${status === option.value ? "text-dark-foreground" : "text-foreground"}`}>
              {orders.filter((order) => order.status === option.value).length}
            </span>
            <span className={`mt-1 block text-xs font-semibold ${status === option.value ? "text-dark-foreground/65" : "text-muted-foreground"}`}>{option.label}</span>
          </button>
        ))}
      </section>

      <div className="grid gap-4 rounded-panel border border-border bg-surface p-4 shadow-soft md:grid-cols-[1fr_16rem]">
        <div className="grid gap-2">
          <FieldLabel htmlFor="order-search">Buscar pedido</FieldLabel>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="order-search" value={query} onChange={(event) => setQuery(event.target.value)} className="rounded-panel pl-10" placeholder="Referencia o estado del contacto" />
          </div>
        </div>
        <div className="grid gap-2">
          <FieldLabel htmlFor="order-status">Estado</FieldLabel>
          <select id="order-status" value={status} onChange={(event) => setStatus(event.target.value as "ALL" | OrderStatus)} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm">
            {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">{filtered.length} pedidos</p>

      <div className="grid gap-3 md:hidden">
        {filtered.map((order) => (
          <article key={order.id} className="rounded-panel border border-border bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-bold">{order.publicNumber}</h2><p className="text-xs text-muted-foreground">{formatAdminDateTime(order.createdAt)}</p></div>
              <StatusBadge status={order.status} />
            </div>
            <div className="mt-4 flex items-center justify-between text-sm"><span>{order.contactLabel}</span><strong>{formatUyu(order.subtotalMinor)}</strong></div>
            <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="outline" size="sm" asChild><Link href={`/admin/pedidos/${order.id}`}><Eye aria-hidden="true" /> Ver detalle</Link></Button>{order.whatsappContactUrl ? <Button variant="outline" size="sm" asChild><a href={order.whatsappContactUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> WhatsApp</a></Button> : null}</div>
          </article>
        ))}
      </div>

      <AdminTableContainer className="hidden md:block">
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell>Referencia</AdminTableHeaderCell>
              <AdminTableHeaderCell>Fecha</AdminTableHeaderCell>
              <AdminTableHeaderCell>Contacto</AdminTableHeaderCell>
              <AdminTableHeaderCell>Ítems</AdminTableHeaderCell>
              <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
              <AdminTableHeaderCell>Subtotal</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Acción</AdminTableHeaderCell>
            </tr>
          </AdminTableHead>
          <tbody>
            {filtered.map((order) => (
              <tr key={order.id} className="hover:bg-muted/35">
                <AdminTableCell className="font-bold">{order.publicNumber}</AdminTableCell>
                <AdminTableCell className="text-muted-foreground">{formatAdminDateTime(order.createdAt)}</AdminTableCell>
                <AdminTableCell>{order.contactLabel}</AdminTableCell>
                <AdminTableCell>{order.items.reduce((total, item) => total + item.quantity, 0)}</AdminTableCell>
                <AdminTableCell><StatusBadge status={order.status} /></AdminTableCell>
                <AdminTableCell className="font-semibold tabular-nums">{formatUyu(order.subtotalMinor)}</AdminTableCell>
                <AdminTableCell className="text-right"><div className="flex justify-end gap-1">{order.whatsappContactUrl ? <Button variant="ghost" size="sm" asChild><a href={order.whatsappContactUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> WhatsApp</a></Button> : null}<Button variant="ghost" size="sm" asChild><Link href={`/admin/pedidos/${order.id}`}><Eye aria-hidden="true" /> Ver</Link></Button></div></AdminTableCell>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminTableContainer>
    </div>
  );
}

export { OrdersAdminView };
