import type { Metadata } from "next";

import { ProductsAdminView } from "@/components/admin/products-admin-view";
import { listAdminProducts } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Productos" };

export default async function AdminProductsPage() {
  return <ProductsAdminView products={await listAdminProducts()} />;
}
