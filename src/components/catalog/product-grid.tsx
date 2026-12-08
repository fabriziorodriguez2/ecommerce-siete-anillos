import { ProductCard } from "@/components/catalog/product-card";
import { formatUyu, type Product } from "@/modules/catalog";
import { cn } from "@/lib/utils";

type ProductGridProps = {
  products: Product[];
  className?: string;
};

function ProductGrid({ products, className }: ProductGridProps) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-5 lg:grid-cols-4", className)}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          name={product.name}
          price={formatUyu(product.priceMinor)}
          href={`/productos/${product.slug}`}
          imageSrc={product.images[0]?.src}
          imageAlt={product.images[0]?.alt}
          availability={product.availability}
          demonstration={product.demonstration}
        />
      ))}
    </div>
  );
}

export { ProductGrid };
