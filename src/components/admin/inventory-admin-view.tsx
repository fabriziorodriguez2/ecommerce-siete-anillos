"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Search, SlidersHorizontal } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminTable,
  AdminTableCell,
  AdminTableContainer,
  AdminTableHead,
  AdminTableHeaderCell,
} from "@/components/admin/admin-table";
import { PersistentActionDialog } from "@/components/admin/persistent-action-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminProduct, InventoryMovement } from "@/modules/admin";
import { formatAdminDateTime } from "@/modules/admin";
import { adjustInventoryAction } from "@/modules/persistence/actions";

function AdjustmentFields({ products, defaultProductId, idempotencyKey }: { products: AdminProduct[]; defaultProductId?: string; idempotencyKey: string }) {
  return (
    <div className="grid gap-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <Field>
        <FieldLabel htmlFor={`adjust-product-${defaultProductId ?? "general"}`}>Producto</FieldLabel>
        <select id={`adjust-product-${defaultProductId ?? "general"}`} name="productId" defaultValue={defaultProductId ?? ""} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" required>
          <option value="" disabled>Seleccionar producto</option>
          {products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stockOnHand} u.</option>)}
        </select>
      </Field>
      <Field>
        <FieldLabel htmlFor={`adjust-quantity-${defaultProductId ?? "general"}`}>Variación</FieldLabel>
        <Input id={`adjust-quantity-${defaultProductId ?? "general"}`} name="quantityDelta" type="number" step="1" placeholder="Ej.: 2 o -1" className="rounded-panel" required />
        <FieldDescription>Un valor positivo suma; uno negativo descuenta.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`adjust-reason-${defaultProductId ?? "general"}`}>Motivo</FieldLabel>
        <Input id={`adjust-reason-${defaultProductId ?? "general"}`} name="reason" placeholder="Motivo obligatorio" className="rounded-panel" required />
      </Field>
    </div>
  );
}

function InventoryAdminView({ products, movements, idempotencyKeys, error }: { products: AdminProduct[]; movements: InventoryMovement[]; idempotencyKeys: Record<string, string>; error?: string }) {
  const [query, setQuery] = useState("");
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return products.filter(
      (product) =>
        (!onlyLowStock || product.stockOnHand <= 2) &&
        (!normalized || product.name.toLocaleLowerCase("es").includes(normalized) || product.sku.toLocaleLowerCase("es").includes(normalized)),
    );
  }, [onlyLowStock, products, query]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <AdminPageHeader
        eyebrow="Control de existencias"
        title="Inventario"
        description="Cada ajuste se valida en servidor y genera un movimiento auditable en la misma transacción."
        action={
          <PersistentActionDialog action={adjustInventoryAction} triggerLabel="Nuevo ajuste" title="Ajuste manual" description="El stock y su movimiento se guardarán de forma atómica." confirmLabel="Guardar ajuste">
            <AdjustmentFields products={products} idempotencyKey={idempotencyKeys.general} />
          </PersistentActionDialog>
        }
      />
      {error ? <p role="alert" className="rounded-panel bg-destructive/10 p-4 text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 rounded-panel border border-border bg-surface p-4 shadow-soft md:grid-cols-[1fr_auto] md:items-end">
        <Field>
          <FieldLabel htmlFor="inventory-search">Buscar por producto o SKU</FieldLabel>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="inventory-search" value={query} onChange={(event) => setQuery(event.target.value)} className="rounded-panel pl-10" placeholder="Buscar" />
          </div>
        </Field>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-panel bg-muted px-4 text-sm font-semibold">
          <input type="checkbox" checked={onlyLowStock} onChange={(event) => setOnlyLowStock(event.target.checked)} className="size-4 accent-dark" />
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Sólo stock bajo
        </label>
      </div>

      <div className="grid gap-3 md:hidden">
        {filtered.map((product) => (
          <article key={product.id} className="rounded-panel border border-border bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/admin/productos/${product.id}`} className="block truncate font-bold">{product.name}</Link>
                <p className="text-xs text-muted-foreground">{product.sku}</p>
              </div>
              <StatusBadge status={product.stockOnHand <= 2 ? "LOW_STOCK" : "IN_STOCK"} />
            </div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div><p className="text-xs text-muted-foreground">Disponible</p><p className="text-2xl font-bold tabular-nums">{product.stockOnHand}</p></div>
              <PersistentActionDialog action={adjustInventoryAction} triggerLabel="Ajustar" title={`Ajustar ${product.name}`} description="El ajuste no puede dejar stock negativo." confirmLabel="Guardar ajuste" triggerVariant="ghost">
                <AdjustmentFields products={products} defaultProductId={product.id} idempotencyKey={idempotencyKeys[product.id]} />
              </PersistentActionDialog>
            </div>
          </article>
        ))}
      </div>

      <AdminTableContainer className="hidden md:block">
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell>Producto</AdminTableHeaderCell>
              <AdminTableHeaderCell>SKU</AdminTableHeaderCell>
              <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
              <AdminTableHeaderCell>Disponible</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Acción</AdminTableHeaderCell>
            </tr>
          </AdminTableHead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id} className="hover:bg-muted/35">
                <AdminTableCell><Link href={`/admin/productos/${product.id}`} className="font-bold hover:underline">{product.name}</Link></AdminTableCell>
                <AdminTableCell className="font-mono text-xs text-muted-foreground">{product.sku}</AdminTableCell>
                <AdminTableCell><StatusBadge status={product.stockOnHand <= 2 ? "LOW_STOCK" : "IN_STOCK"} /></AdminTableCell>
                <AdminTableCell className="text-lg font-bold tabular-nums">{product.stockOnHand}</AdminTableCell>
                <AdminTableCell className="text-right">
                  <PersistentActionDialog action={adjustInventoryAction} triggerLabel="Ajustar" title={`Ajustar ${product.name}`} description="El ajuste no puede dejar stock negativo." confirmLabel="Guardar ajuste" triggerVariant="ghost">
                    <AdjustmentFields products={products} defaultProductId={product.id} idempotencyKey={idempotencyKeys[product.id]} />
                  </PersistentActionDialog>
                </AdminTableCell>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminTableContainer>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-[-0.025em]">Movimientos recientes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Historial append-only persistido.</p>
        </div>
        <AdminTableContainer>
          <AdminTable>
            <AdminTableHead>
              <tr>
                <AdminTableHeaderCell>Fecha</AdminTableHeaderCell>
                <AdminTableHeaderCell>Producto</AdminTableHeaderCell>
                <AdminTableHeaderCell>Tipo</AdminTableHeaderCell>
                <AdminTableHeaderCell>Variación</AdminTableHeaderCell>
                <AdminTableHeaderCell>Saldo</AdminTableHeaderCell>
                <AdminTableHeaderCell>Motivo</AdminTableHeaderCell>
              </tr>
            </AdminTableHead>
            <tbody>
              {movements.map((movement) => {
                const product = products.find((item) => item.id === movement.productId);
                return (
                  <tr key={movement.id}>
                    <AdminTableCell className="text-muted-foreground">{formatAdminDateTime(movement.occurredAt)}</AdminTableCell>
                    <AdminTableCell className="font-bold">{product?.name ?? "Producto archivado"}</AdminTableCell>
                    <AdminTableCell className="font-mono text-xs">{movement.type}</AdminTableCell>
                    <AdminTableCell>
                      <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${movement.quantityDelta > 0 ? "text-success" : "text-destructive"}`}>
                        {movement.quantityDelta > 0 ? <ArrowUp className="size-4" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
                        {movement.quantityDelta > 0 ? "+" : ""}{movement.quantityDelta}
                      </span>
                    </AdminTableCell>
                    <AdminTableCell className="font-bold tabular-nums">{movement.balanceAfter}</AdminTableCell>
                    <AdminTableCell>{movement.reason}</AdminTableCell>
                  </tr>
                );
              })}
            </tbody>
          </AdminTable>
        </AdminTableContainer>
      </section>
    </div>
  );
}

export { InventoryAdminView };
