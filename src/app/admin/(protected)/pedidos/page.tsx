import type { Metadata } from "next";

import { OrdersAdminView } from "@/components/admin/orders-admin-view";
import { listAdminOrders } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Pedidos" };

export default async function AdminOrdersPage() {
  return <OrdersAdminView orders={await listAdminOrders()} />;
}
