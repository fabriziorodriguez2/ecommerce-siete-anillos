import type { Metadata } from "next";

import { CategoriesAdminView } from "@/components/admin/categories-admin-view";
import { listAdminCategories } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Categorías" };

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const code = (await searchParams).error;
  const error = code === "has-products" ? "La categoría contiene productos y no se puede eliminar." : code ? "No se pudo completar la operación. Revisá los datos." : undefined;
  return <CategoriesAdminView categories={await listAdminCategories()} error={error} />;
}
