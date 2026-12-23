import type { Metadata } from "next";

import { CategoriesAdminView } from "@/components/admin/categories-admin-view";
import { listAdminCollections } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Colecciones" };

const errors: Record<string, string> = {
  invalid: "Revisá los datos de la colección.",
  duplicate: "Ya existe una colección con esa dirección web.",
  delete: "No se pudo eliminar la colección. Si tiene productos, quitáselos primero.",
};

export default async function AdminCollectionsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const code = (await searchParams).error;
  return <CategoriesAdminView kind="collection" items={await listAdminCollections()} error={code ? errors[code] ?? "No se pudo completar la operación." : undefined} />;
}
