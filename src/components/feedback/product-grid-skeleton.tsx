import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ProductGridSkeletonProps = {
  count?: number;
  className?: string;
};

function ProductGridSkeleton({ count = 4, className }: ProductGridSkeletonProps) {
  return (
    <div
      className={cn("grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4", className)}
      aria-label="Cargando productos"
      aria-busy="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="min-w-0">
          <Skeleton className="aspect-square rounded-none" />
          <Skeleton className="mt-3 h-5 w-4/5" />
          <Skeleton className="mt-2 h-4 w-2/5" />
          <Skeleton className="mt-2 h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export { ProductGridSkeleton };
