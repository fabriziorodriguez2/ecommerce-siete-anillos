import type { Metadata } from "next";

import { BusinessSettingsForm } from "@/components/admin/business-settings-form";
import { getStoreSettings } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Configuración" };

export default async function AdminSettingsPage() {
  return <BusinessSettingsForm settings={await getStoreSettings()} />;
}
