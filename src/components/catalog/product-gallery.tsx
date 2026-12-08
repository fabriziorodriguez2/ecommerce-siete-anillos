"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Gem, Maximize2, X } from "lucide-react";

import type { ProductImage } from "@/modules/catalog";
import { cn } from "@/lib/utils";

type ProductGalleryProps = {
  images: ProductImage[];
  productName: string;
};

function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="grid gap-3">
      <div className="group relative aspect-[4/5] overflow-hidden bg-muted shadow-card">
        {activeImage ? <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover"
        /> : <div className="grid size-full place-items-center text-champagne" role="img" aria-label={`Imagen pendiente de ${productName}`}><Gem className="size-20 stroke-1" aria-hidden="true" /></div>}
        {activeImage ? <button type="button" onClick={() => dialogRef.current?.showModal()} className="absolute bottom-4 right-4 inline-flex min-h-11 items-center gap-2 rounded-control bg-surface/92 px-4 text-sm font-semibold shadow-card backdrop-blur transition-transform group-hover:-translate-y-0.5"><Maximize2 className="size-4" aria-hidden="true" /> Ampliar</button> : null}
      </div>

      {activeImage ? <dialog ref={dialogRef} className="m-auto h-[min(92vh,64rem)] w-[min(94vw,72rem)] max-w-none overflow-hidden bg-dark p-0 text-dark-foreground shadow-lifted backdrop:bg-dark/80" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="relative size-full">
          <Image src={activeImage.src} alt={activeImage.alt} fill sizes="94vw" className="object-contain p-4 sm:p-10" />
          <button type="button" onClick={() => dialogRef.current?.close()} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-dark-foreground text-dark shadow-card" aria-label="Cerrar imagen ampliada"><X className="size-5" aria-hidden="true" /></button>
        </div>
      </dialog> : null}

      {images.length > 1 ? (
        <div className="grid grid-cols-3 gap-3" aria-label={`Galería de ${productName}`}>
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
              aria-pressed={activeIndex === index}
              className={cn(
                "relative aspect-square overflow-hidden border-2 bg-muted transition-colors",
                activeIndex === index ? "border-dark" : "border-transparent hover:border-champagne",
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
