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
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { InventoryMovement, StockRow } from "@/modules/admin";
import { formatAdminDateTime } from "@/modules/admin";
import { adjustInventoryAction } from "@/modules/persistence/actions";

const LOW_STOCK = 2;

const movementLabels: Record<InventoryMovement["type"], string> = {
  OPENING_BALANCE: "Saldo inicial",
  MANUAL_ADJUSTMENT: "Ajuste manual",
  ORDER_CONFIRMATION: "Pedido confirmado",
  ORDER_CANCELLATION: "Pedido cancelado",
  STOCK_TRANSFER: "Reparto entre variantes",
};

function AdjustmentFields({ rows, target, idempotencyKey }: { rows: StockRow[]; target?: string; idempotencyKey: string }) {
  const id = target ?? "general";
  return (
    <div className="grid gap-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <Field>
        <FieldLabel htmlFor={`adjust-product-${id}`}>Producto</FieldLabel>
        <NativeSelect id={`adjust-product-${id}`} name="target" defaultValue={target ?? ""} required>
          <option value="" disabled>Seleccionar producto</option>
          {rows.filter((row) => row.adjustable).map((row) => <option key={row.target} value={row.target}>{[row.productName, row.variantTitle].filter(Boolean).join(" · ")} · {row.stock} u.</option>)}
        </NativeSelect>
      </Field>
      <Field>
        <FieldLabel htmlFor={`adjust-quantity-${id}`}>Variación</FieldLabel>
        <Input id={`adjust-quantity-${id}`} name="quantityDelta" type="number" step="1" placeholder="Ej.: 2 o -1" required />
        <FieldDescription>Un valor positivo suma; uno negativo descuenta.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`adjust-reason-${id}`}>Motivo</FieldLabel>
        <Input id={`adjust-reason-${id}`} name="reason" placeholder="Ej.: ingreso de mercadería" minLength={3} required />
      </Field>
    </div>
  );
}

function StockStatus({ row }: { row: StockRow }) {
  if (!row.adjustable) return <span className="text-sm text-muted-foreground">Sin asignar</span>;
  if (row.note) return <span className="text-sm text-muted-foreground">{row.note}</span>;
  return <StatusBadge status={row.stock === 0 ? "OUT_OF_STOCK" : row.stock <= LOW_STOCK ? "LOW_STOCK" : "IN_STOCK"} />;
}

function RowAction({ row, idempotencyKey }: { row: StockRow; idempotencyKey: string }) {
  if (!row.adjustable) return <Button variant="ghost" asChild><Link href={`/admin/productos/${row.productId}#variantes`}>Repartir</Link></Button>;
  return (
    <PersistentActionDialog action={adjustInventoryAction} triggerLabel="Ajustar" title={`Ajustar ${[row.productName, row.variantTitle].filter(Boolean).join(" · ")}`} description="El ajuste no puede dejar stock negativo." confirmLabel="Guardar ajuste" triggerVariant="ghost">
      <AdjustmentFields rows={[row]} target={row.target} idempotencyKey={idempotencyKey} />
    </PersistentActionDialog>
  );
}

function InventoryAdminView({ rows, movements, idempotencyKeys, error }: { rows: StockRow[]; movements: InventoryMovement[]; idempotencyKeys: Record<string, string>; error?: string }) {
  const [query, setQuery] = useState("");
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return rows.filter(
      (row) =>
        (!onlyLowStock || (row.adjustable && !row.note && row.stock <= LOW_STOCK)) &&
        (!normalized || `${row.productName} ${row.variantTitle ?? ""} ${row.sku ?? ""}`.toLocaleLowerCase("es").includes(normalized)),
    );
  }, [onlyLowStock, query, rows]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <AdminPageHeader
        title="Inventario"
        description="Cada ajuste queda registrado con su motivo. El stock también se descuenta al confirmar un pedido y se repone si lo cancelás."
        action={
          <PersistentActionDialog action={adjustInventoryAction} triggerLabel="Nuevo ajuste" title="Ajuste manual" description="Queda registrado en el historial." confirmLabel="Guardar ajuste">
            <AdjustmentFields rows={rows} idempotencyKey={idempotencyKeys.general} />
          </PersistentActionDialog>
        }
      />
      {error ? <p role="alert" className="rounded-panel bg-destructive/10 p-4 text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 rounded-panel border border-border bg-surface p-4 shadow-soft md:grid-cols-[1fr_auto] md:items-end">
        <Field>
          <FieldLabel htmlFor="inventory-search">Buscar por producto</FieldLabel>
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

      <ul className="border border-border bg-surface md:hidden">
        {filtered.map((row) => (
          <li key={row.target} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-border px-4 py-3 last:border-0">
            <div className="min-w-0">
              <Link href={`/admin/productos/${row.productId}`} className="block font-semibold">{row.productName}</Link>
              {row.variantTitle ? <p className="text-sm">{row.variantTitle}</p> : null}
              <div className="mt-1"><StockStatus row={row} /></div>
            </div>
            <div className="text-right"><p className="text-xl font-semibold tabular-nums">{row.stock}</p><RowAction row={row} idempotencyKey={idempotencyKeys[row.target]} /></div>
          </li>
        ))}
      </ul>

      <AdminTableContainer className="hidden md:block">
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell>Producto</AdminTableHeaderCell>
              <AdminTableHeaderCell>Variante</AdminTableHeaderCell>
              <AdminTableHeaderCell>SKU</AdminTableHeaderCell>
              <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
              <AdminTableHeaderCell>Stock</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Acción</AdminTableHeaderCell>
            </tr>
          </AdminTableHead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.target} className="hover:bg-muted/35">
                <AdminTableCell><Link href={`/admin/productos/${row.productId}`} className="font-bold hover:underline">{row.productName}</Link></AdminTableCell>
                <AdminTableCell>{row.variantTitle ?? "—"}</AdminTableCell>
                <AdminTableCell className="text-muted-foreground">{row.sku ?? "—"}</AdminTableCell>
                <AdminTableCell><StockStatus row={row} /></AdminTableCell>
                <AdminTableCell className="text-lg font-bold tabular-nums">{row.stock}</AdminTableCell>
                <AdminTableCell className="text-right"><RowAction row={row} idempotencyKey={idempotencyKeys[row.target]} /></AdminTableCell>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminTableContainer>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-[-0.025em]">Movimientos recientes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Los últimos 100, del más nuevo al más viejo.</p>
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
              {movements.map((movement) => (
                  <tr key={movement.id}>
                    <AdminTableCell className="text-muted-foreground">{formatAdminDateTime(movement.occurredAt)}</AdminTableCell>
                    <AdminTableCell className="font-bold">{movement.productName}{movement.variantTitle ? <span className="block text-sm font-normal text-muted-foreground">{movement.variantTitle}</span> : null}</AdminTableCell>
                    <AdminTableCell >{movementLabels[movement.type]}</AdminTableCell>
                    <AdminTableCell>
                      <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${movement.quantityDelta > 0 ? "text-success" : "text-destructive"}`}>
                        {movement.quantityDelta > 0 ? <ArrowUp className="size-4" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
                        {movement.quantityDelta > 0 ? "+" : ""}{movement.quantityDelta}
                      </span>
                    </AdminTableCell>
                    <AdminTableCell className="font-bold tabular-nums">{movement.balanceAfter}</AdminTableCell>
                    <AdminTableCell>{movement.reason}</AdminTableCell>
                  </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminTableContainer>
      </section>
    </div>
  );
}

export { InventoryAdminView };
