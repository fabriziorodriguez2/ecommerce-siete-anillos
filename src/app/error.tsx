"use client";

import { Button } from "@/components/ui/button";

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl content-center px-5 py-16">
      <h1 className="font-display text-5xl font-medium text-dark">No pudimos cargar esta página</h1>
      <p className="mt-4 text-muted-foreground">Probá de nuevo en unos segundos.</p>
      <div className="mt-7">
        <Button onClick={reset}>Reintentar</Button>
      </div>
    </main>
  );
}
