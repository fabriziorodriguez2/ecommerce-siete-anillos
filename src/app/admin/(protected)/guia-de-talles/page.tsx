import type { Metadata } from "next";

import { SizeGuideForm } from "@/components/admin/size-guide-form";
import { getAdminSizeGuide } from "@/modules/persistence/admin-queries";

export const metadata: Metadata = { title: "Guía de talles" };

export default async function AdminSizeGuidePage() {
  return <SizeGuideForm guide={await getAdminSizeGuide()} />;
}
