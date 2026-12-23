"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Edit3, Plus, Search } from "lucide-react";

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
import type { AdminProduct, AdminProductStatus } from "@/modules/admin";
import { formatUyu, priceRange } from "@/modules/catalog";

/** Con variantes el precio y el stock salen de las combinaciones, no del precio base. */
function productSummary(product: AdminProduct) {
  const range = product.hasVariants ? priceRange(product.variants.filter((variant) => variant.isActive).map(({ priceMinor }) => ({ priceMinor }))) : null;
  return {
    price: `${range?.varies ? "Desde " : ""}${formatUyu(range?.fromMinor ?? product.priceMinor)}`,
    detail: product.hasVariants
      ? `${product.variants.length} ${product.variants.length === 1 ? "variante" : "variantes"}${product.stockOnHand ? ` · ${product.stockOnHand} u. sin asignar` : ""}`
      : null,
  };
}

function ProductsAdminView({ products }: { products: AdminProduct[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"ALL" | AdminProductStatus>("ALL");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return products.filter(
      (product) =>
        (status === "ALL" || product.status === status) &&
        (!normalized || product.name.toLocaleLowerCase("es").includes(normalized)),
    );
  }, [products, query, status]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        title="Productos"
        description="Gestioná contenido, publicación, fotografías, precios y stock desde un único lugar."
        action={
          <Button asChild>
            <Link href="/admin/productos/nuevo"><Plus aria-hidden="true" /> Nuevo producto</Link>
          </Button>
        }
      />

      <div className="grid gap-4 rounded-panel border border-border bg-surface p-4 shadow-soft md:grid-cols-[1fr_13rem]">
        <div className="grid gap-2">
          <FieldLabel htmlFor="admin-product-search">Buscar producto</FieldLabel>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="admin-product-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="rounded-panel pl-10"
              placeholder="Nombre del producto"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <FieldLabel htmlFor="admin-product-status">Estado</FieldLabel>
          <select
            id="admin-product-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as "ALL" | AdminProductStatus)}
            className="h-12 rounded-panel border border-input bg-surface px-3 text-sm"
          >
            <option value="ALL">Todos</option>
            <option value="ACTIVE">Publicados</option>
            <option value="DRAFT">Borradores</option>
            <option value="ARCHIVED">Archivados</option>
          </select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">{filtered.length} productos</p>

      <div className="grid gap-3 md:hidden">
        {filtered.map((product) => (
          <article key={product.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-panel border border-border bg-surface p-3 shadow-soft">
            <div className="relative aspect-square overflow-hidden rounded-panel bg-muted">
              {product.images[0] ? <Image src={product.images[0].src} alt={product.images[0].alt} fill sizes="72px" className="object-cover" /> : <span className="sr-only">Sin foto</span>}
            </div>
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold">{product.name}</h2>
                  {productSummary(product).detail ? <p className="text-xs text-muted-foreground">{productSummary(product).detail}</p> : null}
                </div>
                <StatusBadge status={product.status} />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span>{productSummary(product).price}</span>
                <span className="font-bold">{product.totalStock} u.</span>
              </div>
              <Button variant="outline" size="sm" className="mt-3 w-full" asChild>
                <Link href={`/admin/productos/${product.id}`}><Edit3 aria-hidden="true" /> Editar</Link>
              </Button>
            </div>
          </article>
        ))}
      </div>

      <AdminTableContainer className="hidden md:block">
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell>Producto</AdminTableHeaderCell>
              <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
              <AdminTableHeaderCell>Precio</AdminTableHeaderCell>
              <AdminTableHeaderCell>Stock</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Acción</AdminTableHeaderCell>
            </tr>
          </AdminTableHead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id} className="hover:bg-muted/35">
                <AdminTableCell>
                  <div className="flex items-center gap-3">
                    <div className="relative size-12 overflow-hidden rounded-panel bg-muted">
                      {product.images[0] ? <Image src={product.images[0].src} alt="" fill sizes="48px" className="object-cover" /> : <span className="sr-only">Sin foto</span>}
                    </div>
                    <span className="max-w-72"><span className="block truncate font-bold">{product.name}</span>{productSummary(product).detail ? <span className="block text-xs text-muted-foreground">{productSummary(product).detail}</span> : null}</span>
                  </div>
                </AdminTableCell>
                <AdminTableCell><StatusBadge status={product.status} /></AdminTableCell>
                <AdminTableCell className="tabular-nums">{productSummary(product).price}</AdminTableCell>
                <AdminTableCell className="font-bold tabular-nums">{product.totalStock}</AdminTableCell>
                <AdminTableCell className="text-right">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/admin/productos/${product.id}`}><Edit3 aria-hidden="true" /> Editar</Link>
                  </Button>
                </AdminTableCell>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminTableContainer>
    </div>
  );
}

export { ProductsAdminView };
