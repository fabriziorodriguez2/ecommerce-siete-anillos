import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ProductGridSkeletonProps = {
  count?: number;
  className?: string;
};

function ProductGridSkeleton({ count = 4, className }: ProductGridSkeletonProps) {
  return (
    <div
      className={cn("grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-5 lg:grid-cols-4", className)}
      aria-label="Cargando productos"
      aria-busy="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="min-w-0">
          <div className="bg-surface p-1.5 shadow-soft">
            <Skeleton className="aspect-[4/5]" />
          </div>
          <Skeleton className="mt-4 h-4 w-4/5" />
          <Skeleton className="mt-2 h-3 w-2/5" />
        </div>
      ))}
    </div>
  );
}

export { ProductGridSkeleton };
