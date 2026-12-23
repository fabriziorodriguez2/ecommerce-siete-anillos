"use client";

import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center">
      <EmptyState
        title="No pudimos cargar esta sección"
        description="Intentá nuevamente. Si el problema continúa, escribinos."
        action={<div className="flex flex-wrap justify-center gap-3"><Button onClick={reset}>Reintentar</Button><Button variant="outline" asChild><Link href="/contacto">Contacto</Link></Button></div>}
      />
    </main>
  );
}
