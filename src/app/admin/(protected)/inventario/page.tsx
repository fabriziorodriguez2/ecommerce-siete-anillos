import type { Metadata } from "next";
import { randomUUID } from "node:crypto";

import { InventoryAdminView } from "@/components/admin/inventory-admin-view";
import { stockRows } from "@/modules/admin";
import { listAdminProducts, listInventoryMovements } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Inventario" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [products, movements] = await Promise.all([listAdminProducts(), listInventoryMovements()]);
  const code = (await searchParams).error;
  const error = code === "stock" ? "El ajuste dejaría stock negativo. No se realizó ningún cambio." : code === "missing" ? "El producto ya no existe." : code === "variant" ? "Ese producto tiene variantes: elegí cuál ajustar." : code ? "Revisá la cantidad y el motivo del ajuste." : undefined;
  const rows = stockRows(products);
  const idempotencyKeys = Object.fromEntries(["general", ...rows.map((row) => row.target)].map((target) => [target, randomUUID()]));
  return <InventoryAdminView rows={rows} movements={movements} idempotencyKeys={idempotencyKeys} error={error} />;
}
