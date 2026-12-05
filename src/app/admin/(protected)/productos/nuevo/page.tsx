import type { Metadata } from "next";

import { ProductForm } from "@/components/admin/product-form";
import { listAdminCategories } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NewAdminProductPage() {
  return <ProductForm categories={await listAdminCategories()} />;
}
