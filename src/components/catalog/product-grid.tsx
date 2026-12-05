import { ProductCard } from "@/components/catalog/product-card";
import { formatUyu, type Product } from "@/modules/catalog";
import { cn } from "@/lib/utils";

type ProductGridProps = {
  products: Product[];
  className?: string;
  priorityCount?: number;
};

function ProductGrid({ products, className, priorityCount = 0 }: ProductGridProps) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4", className)}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          name={product.name}
          price={formatUyu(product.priceMinor)}
          href={`/productos/${product.slug}`}
          imageSrc={product.images[0]?.src}
          imageAlt={product.images[0]?.alt}
          hoverImageSrc={product.images[1]?.src}
          material={product.material}
          isNew={product.isNew}
          availability={product.availability}
          demonstration={product.demonstration}
          priority={index < priorityCount}
        />
      ))}
    </div>
  );
}

export { ProductGrid };
