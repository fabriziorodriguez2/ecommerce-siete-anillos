import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct, listAdminCategories } from "@/modules/persistence/admin-queries";

type AdminProductPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditAdminProductPage({ params, searchParams }: AdminProductPageProps) {
  const { id } = await params;
  const error = (await searchParams).error;
  const [product, categories] = await Promise.all([getAdminProduct(id), listAdminCategories()]);
  if (!product) notFound();
  const message = error === "history" ? "El producto tiene historial y debe archivarse en lugar de eliminarse." : error?.startsWith("image") ? "No se pudo completar la operación con la imagen." : undefined;
  return <ProductForm product={product} categories={categories} externalError={message} />;
}
