import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct, listAdminCategories } from "@/modules/persistence/admin-queries";

type AdminProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; created?: string }>;
};

export const metadata: Metadata = { title: "Editar producto" };

const errorMessages: Record<string, string> = {
  history: "El producto tiene historial y debe archivarse en lugar de eliminarse.",
  delete: "No se pudo eliminar el producto.",
  "image-delete": "No se pudo eliminar la imagen.",
  "image-cover": "No se pudo cambiar la portada.",
};

export default async function EditAdminProductPage({ params, searchParams }: AdminProductPageProps) {
  const { id } = await params;
  const { error, created } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [product, categories] = await Promise.all([getAdminProduct(id), listAdminCategories()]);
  if (!product) notFound();
  const notice = created === "1"
    ? product.status === "ACTIVE"
      ? "Producto creado y publicado. Ahora cargá sus fotografías."
      : "Producto creado como borrador. Cargá sus fotografías y publicalo cuando esté listo."
    : undefined;
  return (
    <ProductForm
      product={product}
      categories={categories}
      externalError={error ? errorMessages[error] ?? "No se pudo completar la operación." : undefined}
      notice={notice}
    />
  );
}
