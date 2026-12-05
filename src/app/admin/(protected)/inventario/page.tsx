import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { InventoryAdminView } from "@/components/admin/inventory-admin-view";
import { listAdminProducts, listInventoryMovements } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Inventario" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [products, movements] = await Promise.all([listAdminProducts(), listInventoryMovements()]);
  const code = (await searchParams).error;
  const error = code === "stock" ? "El ajuste dejaría stock negativo. No se realizó ningún cambio." : code === "missing" ? "El producto ya no existe." : code ? "Revisá la cantidad y el motivo del ajuste." : undefined;
  const idempotencyKeys = Object.fromEntries([["general", randomUUID()], ...products.map((product) => [product.id, randomUUID()])]);
  return <InventoryAdminView products={products} movements={movements} idempotencyKeys={idempotencyKeys} error={error} />;
}
