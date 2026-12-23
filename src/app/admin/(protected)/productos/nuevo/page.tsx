import type { Metadata } from "next";

import { ProductForm } from "@/components/admin/product-form";
import { listAdminCategories, listAdminCollections } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NewAdminProductPage() {
  const [categories, collections] = await Promise.all([listAdminCategories(), listAdminCollections()]);
  return <ProductForm categories={categories} collections={collections} />;
}
