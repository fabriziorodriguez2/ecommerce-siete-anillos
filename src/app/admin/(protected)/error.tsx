"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="rounded-panel border border-destructive/20 bg-surface p-8 shadow-soft"><h1 className="text-2xl font-bold">No se pudo completar la operación</h1><p className="mt-3 text-sm text-muted-foreground">Los cambios no se confirmaron. Revisá los datos e intentá nuevamente.</p><Button className="mt-6" onClick={reset}>Reintentar</Button></div>;
}
