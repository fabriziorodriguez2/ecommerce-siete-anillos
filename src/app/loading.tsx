import { ProductGridSkeleton } from "@/components/feedback/product-grid-skeleton";
import { Container, Section } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Cargando contenido">
      <Section>
        <Container>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-6 h-16 max-w-2xl" />
          <Skeleton className="mt-4 h-5 max-w-xl" />
          <ProductGridSkeleton className="mt-12" />
        </Container>
      </Section>
    </main>
  );
}
