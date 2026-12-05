import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

type ProductCardProps = {
  name: string;
  price: string;
  href: string;
  imageSrc?: string;
  imageAlt?: string;
  /** Segunda foto opcional: se muestra al pasar el cursor en dispositivos con hover. */
  hoverImageSrc?: string;
  material?: string;
  isNew?: boolean;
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
  hoverImageSrc,
  material,
  isNew = false,
  availability = "available",
  className,
  priority = false,
  demonstration = false,
}: ProductCardProps) {
  const unavailable = availability === "out-of-stock";
  const sizes = "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw";

  return (
    <article className={cn("group min-w-0", className)}>
      <Link href={href} className="block focus-visible:outline-offset-4">
        <div className="relative grid aspect-square place-items-center overflow-hidden bg-surface">
          {imageSrc ? (
            <>
              <Image
                src={imageSrc}
                alt={imageAlt ?? name}
                fill
                preload={priority}
                sizes={sizes}
                className={cn(
                  "object-cover transition-opacity duration-300",
                  unavailable && "opacity-70",
                  hoverImageSrc && "group-hover:opacity-0",
                )}
              />
              {hoverImageSrc ? (
                <Image
                  src={hoverImageSrc}
                  alt=""
                  fill
                  sizes={sizes}
                  className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
              ) : null}
            </>
          ) : (
            <span className="text-sm text-muted-foreground">Sin foto</span>
          )}
        </div>
        <div className="pt-3">
          <h3 className="break-words font-display text-xl font-medium leading-tight text-dark decoration-champagne underline-offset-4 group-hover:underline">
            {name}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {[material, unavailable ? "Agotado" : isNew ? "Nuevo" : null, demonstration ? "Demostración" : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{price}</p>
        </div>
      </Link>
    </article>
  );
}

export { ProductCard };
export type { ProductCardProps };
