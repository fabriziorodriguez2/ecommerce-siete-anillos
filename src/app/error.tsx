"use client";

import { Button } from "@/components/ui/button";

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-[60vh] place-items-center px-5 text-center"><div className="max-w-lg"><p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Algo salió mal</p><h1 className="mt-4 font-display text-5xl font-semibold">No pudimos cargar esta sección</h1><p className="mt-4 text-muted-foreground">Intentá nuevamente. Si el problema continúa, contactanos.</p><Button className="mt-7" onClick={reset}>Reintentar</Button></div></main>;
}
