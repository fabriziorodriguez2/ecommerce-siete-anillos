import Image from "next/image";
import Link from "next/link";
import { Gem } from "lucide-react";

import { cn } from "@/lib/utils";

type ProductCardProps = {
  name: string;
  price: string;
  href: string;
  imageSrc?: string;
  imageAlt?: string;
  availability?: "available" | "out-of-stock";
  className?: string;
  priority?: boolean;
  demonstration?: boolean;
};

function ProductCard({
  name,
  price,
  href,
  imageSrc,
  imageAlt,
  availability = "available",
  className,
  priority = false,
  demonstration = false,
}: ProductCardProps) {
  const unavailable = availability === "out-of-stock";

  return (
    <article className={cn("group min-w-0", className)}>
      <Link href={href} className="block focus-visible:outline-offset-4">
        <div className="overflow-hidden bg-surface p-1.5 shadow-soft transition-[box-shadow,transform] duration-500 group-hover:-translate-y-1 group-hover:shadow-lifted">
          <div className="product-media-sheen relative aspect-[4/5] overflow-hidden bg-muted">
            {imageSrc ? (
              <Image
                src={imageSrc}
                alt={imageAlt ?? name}
                fill
                priority={priority}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={cn(
                  "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]",
                  unavailable && "grayscale-[35%]",
                )}
              />
            ) : (
              <div
                className="grid size-full place-items-center bg-muted text-champagne"
                role="img"
                aria-label={imageAlt ?? `Imagen pendiente de ${name}`}
              >
                <Gem className="size-14 stroke-[1.25]" aria-hidden="true" />
              </div>
            )}
            {unavailable ? (
              <span className="absolute left-3 top-3 rounded-control bg-surface/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-soft">
                Sin stock
              </span>
            ) : null}
            {demonstration ? (
              <span className="absolute bottom-3 left-3 rounded-control bg-dark/90 px-3 py-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-dark-foreground shadow-soft">
                Demo
              </span>
            ) : null}
          </div>
        </div>
        <div className="px-1 pb-1 pt-4">
          <div className="mb-2 h-px w-0 bg-dark transition-all duration-500 group-hover:w-8" aria-hidden="true" />
          <h3 className="truncate text-[0.9375rem] font-semibold tracking-[-0.015em] text-foreground">
            {name}
          </h3>
          <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{price}</p>
        </div>
      </Link>
    </article>
  );
}

export { ProductCard };
export type { ProductCardProps };
