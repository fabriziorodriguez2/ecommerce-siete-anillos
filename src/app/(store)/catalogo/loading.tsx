import { ProductGridSkeleton } from "@/components/feedback/product-grid-skeleton";
import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Cargando catálogo">
      <Container className="pb-[var(--section-space)] pt-20 sm:pt-28">
        <Skeleton className="h-14 max-w-sm" />
        <ProductGridSkeleton className="mt-32" />
      </Container>
    </main>
  );
}
