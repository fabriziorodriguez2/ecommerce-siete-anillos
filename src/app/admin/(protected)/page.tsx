import Link from "next/link";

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
import { formatAdminDateTime } from "@/modules/admin";
import { formatUyu } from "@/modules/catalog";
import { requireAdmin } from "@/modules/auth/server";
import { listAdminOrders, listAdminProducts } from "@/modules/persistence/admin-queries";

export default async function AdminDashboardPage() {
  const [admin, adminProducts, adminOrders] = await Promise.all([
    requireAdmin(),
    listAdminProducts(),
    listAdminOrders(),
  ]);
  const metrics = [
    {
      label: "Productos publicados",
      value: adminProducts.filter((product) => product.status === "ACTIVE").length,
      detail: `${adminProducts.length} productos en total`,
    },
    {
      label: "Contacto no verificado",
      value: adminOrders.filter((order) => order.status === "AWAITING_CONTACT").length,
      detail: "No se contabiliza como venta",
    },
    {
      label: "Órdenes confirmadas",
      value: adminOrders.filter((order) => order.status === "CONFIRMED").length,
      detail: "Con inventario descontado",
    },
    {
      label: "Productos con stock bajo",
      value: adminProducts.filter((product) => product.stockOnHand <= 2).length,
      detail: "Umbral operativo: 2 unidades",
    },
  ];
  const lowStockProducts = adminProducts.filter((product) => product.stockOnHand <= 2).slice(0, 4);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <AdminPageHeader
        title={`Buen día, ${admin.name}`}
        description="Los contactos pendientes están separados de las órdenes confirmadas y no se contabilizan como ventas."
        action={
          <Button asChild>
            <Link href="/admin/productos/nuevo">Crear producto</Link>
          </Button>
        }
      />

      <section aria-label="Indicadores principales">
        <dl className="grid gap-px overflow-hidden rounded-panel border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="bg-surface p-5">
              <dt className="text-sm font-semibold text-muted-foreground">{metric.label}</dt>
              <dd className="mt-2 text-3xl font-bold tracking-[-0.04em] tabular-nums">{metric.value}</dd>
              <dd className="mt-2 text-xs text-muted-foreground">{metric.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="text-lg font-bold tracking-[-0.025em]">Stock bajo</h2>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/inventario">Ver inventario</Link>
          </Button>
        </div>
        {lowStockProducts.length ? (
          <ul className="divide-y divide-border rounded-panel border border-border bg-surface">
            {lowStockProducts.map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/productos/${product.id}`} className="block truncate text-sm font-bold hover:underline">
                    {product.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{product.sku}</p>
                </div>
                <span className="shrink-0 text-sm font-bold tabular-nums">{product.stockOnHand} u.</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No hay productos con 2 unidades o menos.</p>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.025em]">Pedidos recientes</h2>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/pedidos">Ver todos</Link>
          </Button>
        </div>
        <AdminTableContainer>
          <AdminTable>
            <AdminTableHead>
              <tr>
                <AdminTableHeaderCell>Referencia</AdminTableHeaderCell>
                <AdminTableHeaderCell>Contacto</AdminTableHeaderCell>
                <AdminTableHeaderCell>Fecha</AdminTableHeaderCell>
                <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
                <AdminTableHeaderCell className="text-right">Subtotal</AdminTableHeaderCell>
              </tr>
            </AdminTableHead>
            <tbody>
              {adminOrders.slice(0, 4).map((order) => (
                <tr key={order.id} className="hover:bg-muted/35">
                  <AdminTableCell>
                    <Link href={`/admin/pedidos/${order.id}`} className="font-bold hover:underline">
                      {order.publicNumber}
                    </Link>
                  </AdminTableCell>
                  <AdminTableCell>{order.contactLabel}</AdminTableCell>
                  <AdminTableCell className="text-muted-foreground">{formatAdminDateTime(order.createdAt)}</AdminTableCell>
                  <AdminTableCell><StatusBadge status={order.status} /></AdminTableCell>
                  <AdminTableCell className="text-right font-semibold tabular-nums">{formatUyu(order.subtotalMinor)}</AdminTableCell>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminTableContainer>
      </section>
    </div>
  );
}
