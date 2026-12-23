import { ProductCard } from "@/components/catalog/product-card";
import { cn } from "@/lib/utils";
import type { CatalogItem } from "@/modules/catalog";

type ProductGridProps = {
  items: CatalogItem[];
  /** Cantidad de tarjetas visibles sin desplazar, que cargan su foto con prioridad. */
  priorityCount?: number;
  className?: string;
};

function ProductGrid({ items, priorityCount = 0, className }: ProductGridProps) {
  // "Nuevo" sólo aporta cuando distingue: si casi todo lo visible es nuevo, se omite.
  const highlightNew = items.filter((item) => item.isNew).length * 2 <= items.length;
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-14", className)}>
      {items.map((item, index) => (
        <li key={item.id} className="min-w-0"><ProductCard item={item} priority={index < priorityCount} highlightNew={highlightNew} /></li>
      ))}
    </ul>
  );
}

export { ProductGrid };
