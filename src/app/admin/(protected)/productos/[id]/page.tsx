import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct, listAdminCategories, listAdminCollections } from "@/modules/persistence/admin-queries";

type AdminProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; created?: string; saved?: string }>;
};

export const metadata: Metadata = { title: "Editar producto" };

const errorMessages: Record<string, string> = {
  history: "El producto tiene historial y debe archivarse en lugar de eliminarse.",
  delete: "No se pudo eliminar el producto.",
};

export default async function EditAdminProductPage({ params, searchParams }: AdminProductPageProps) {
  const [{ id }, { error, created, saved }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [product, categories, collections] = await Promise.all([getAdminProduct(id), listAdminCategories(), listAdminCollections()]);
  if (!product) notFound();
  const notice = created === "variants"
    ? "Producto guardado como borrador. Configurá sus variantes y después publicalo."
    : created
      ? product.status === "ACTIVE" ? "Producto creado y publicado." : "Producto creado como borrador."
      : saved ? "Cambios guardados." : undefined;
  return (
    <ProductForm
      // Cada guardado vuelve a montar la ficha con el stock y los identificadores vigentes.
      key={`${product.id}:${saved ?? ""}`}
      product={product}
      categories={categories}
      collections={collections}
      externalError={error ? errorMessages[error] ?? "No se pudo completar la operación." : undefined}
      notice={notice}
      startWithVariants={created === "variants"}
    />
  );
}
