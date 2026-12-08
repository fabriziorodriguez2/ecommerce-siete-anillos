import Link from "next/link";
import { ArrowRight, Boxes, ClipboardClock, Gem, PackageCheck, TriangleAlert } from "lucide-react";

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

const activityBars = [42, 68, 52, 82, 60, 74, 48];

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
      icon: Gem,
    },
    {
      label: "Contacto no verificado",
      value: adminOrders.filter((order) => order.status === "AWAITING_CONTACT").length,
      detail: "No se contabiliza como venta",
      icon: ClipboardClock,
    },
    {
      label: "Órdenes confirmadas",
      value: adminOrders.filter((order) => order.status === "CONFIRMED").length,
      detail: "Con inventario descontado",
      icon: PackageCheck,
    },
    {
      label: "Productos con stock bajo",
      value: adminProducts.filter((product) => product.stockOnHand <= 2).length,
      detail: "Umbral operativo: 2 unidades",
      icon: TriangleAlert,
    },
  ];
  const lowStockProducts = adminProducts.filter((product) => product.stockOnHand <= 2).slice(0, 4);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <AdminPageHeader
        eyebrow="Actividad general"
        title={`Buen día, ${admin.name}`}
        description="Los contactos pendientes están separados de las órdenes confirmadas y no se contabilizan como ventas."
        action={
          <Button asChild>
            <Link href="/admin/productos/nuevo">Crear producto</Link>
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores principales">
        {metrics.map((metric) => (
          <article key={metric.label} className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">{metric.label}</p>
                <p className="mt-3 text-3xl font-bold tracking-[-0.04em] tabular-nums">{metric.value}</p>
              </div>
              <div className="grid size-10 place-items-center rounded-panel bg-champagne-soft text-dark">
                <metric.icon className="size-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">{metric.detail}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.7fr)]">
        <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.025em]">Actividad de solicitudes</h2>
              <p className="mt-1 text-sm text-muted-foreground">Visualización ficticia de los últimos 7 días.</p>
            </div>
            <span className="rounded-control bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">Demo</span>
          </div>
          <div className="mt-8 flex h-48 items-end gap-3 sm:gap-5" aria-label="Gráfico demostrativo de actividad">
            {activityBars.map((height, index) => (
              <div key={index} className="flex h-full flex-1 flex-col justify-end gap-2">
                <div
                  className="w-full rounded-t-panel bg-dark transition-colors hover:bg-champagne"
                  style={{ height: `${height}%` }}
                  title={`${height}% de actividad demostrativa`}
                />
                <span className="text-center text-[0.6875rem] font-semibold text-muted-foreground">
                  {['L', 'M', 'M', 'J', 'V', 'S', 'D'][index]}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.025em]">Stock bajo</h2>
              <p className="mt-1 text-sm text-muted-foreground">Requiere revisión operativa.</p>
            </div>
            <Boxes className="size-5 text-champagne" aria-hidden="true" />
          </div>
          <ul className="mt-5 grid gap-3">
            {lowStockProducts.map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-3 rounded-panel bg-muted/70 p-3">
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
          <Button variant="ghost" className="mt-4 w-full" asChild>
            <Link href="/admin/inventario">Ver inventario <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </section>
      </div>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.025em]">Pedidos recientes</h2>
            <p className="mt-1 text-sm text-muted-foreground">Últimos estados persistidos en el sistema.</p>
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
