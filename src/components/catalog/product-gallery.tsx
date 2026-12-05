"use client";

import { useState } from "react";
import Image from "next/image";

import type { ProductImage } from "@/modules/catalog";
import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  images: ProductImage[];
  productName: string;
};

function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="grid gap-3">
      <div className="relative grid aspect-square place-items-center overflow-hidden bg-surface">
        {activeImage ? <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          fetchPriority="high"
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover"
        /> : <p className="text-sm text-muted-foreground">Sin foto</p>}
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5" role="group" aria-label={`Galería de ${productName}`}>
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
              aria-pressed={activeIndex === index}
              className={cn(
                "relative aspect-square min-h-11 overflow-hidden border bg-surface transition-[border-color,opacity]",
                activeIndex === index ? "border-dark" : "border-transparent opacity-70 hover:border-champagne hover:opacity-100",
              )}
            >
              <Image src={image.src} alt="" fill sizes="20vw" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export { ProductGallery };
