import Link from "next/link";

import { JewelryArt } from "@/components/brand/jewelry-art";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

function NotFoundContent() {
  return (
    <main className="grid min-h-[60vh] place-items-center">
      <EmptyState
        art={<JewelryArt kind="ring" className="w-28" />}
        title="No encontramos esta página"
        description="Puede que la pieza ya no esté publicada o que el enlace haya cambiado."
        action={<Button size="lg" asChild><Link href="/catalogo">Ver catálogo</Link></Button>}
      />
    </main>
  );
}

export { NotFoundContent };
