import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/modules/auth/server";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}
