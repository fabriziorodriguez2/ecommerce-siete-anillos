"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

import { JewelryArt, type JewelryKind } from "@/components/brand/jewelry-art";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/modules/catalog";

type ProductGalleryProps = {
  images: ProductImage[];
  productName: string;
  artKind: JewelryKind;
};

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function ProductGallery({ images, productName, artKind }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const trackRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const zoomAreaRef = useRef<HTMLDivElement>(null);
  const index = Math.min(activeIndex, Math.max(0, images.length - 1));
  const activeImage = images[index];
  const several = images.length > 1;
  const imagesKey = images.map((image) => image.src).join("|");

  // Al cambiar la variante cambian las fotos: se vuelve a la primera de la nueva combinación.
  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
  }, [imagesKey]);

  function show(next: number) {
    const target = (next + images.length) % images.length;
    const track = trackRef.current;
    track?.scrollTo({ left: target * track.clientWidth, behavior: dialogRef.current?.open ? "auto" : scrollBehavior() });
    setActiveIndex(target);
    setZoomed(false);
  }

  function toggleZoom(event: React.MouseEvent<HTMLButtonElement>) {
    const area = zoomAreaRef.current;
    if (!area) return;
    const box = area.getBoundingClientRect();
    // Con teclado no hay coordenadas: se amplía al centro.
    const x = event.detail ? (event.clientX - box.left) / box.width : 0.5;
    const y = event.detail ? (event.clientY - box.top) / box.height : 0.5;
    setZoomed(!zoomed);
    if (!zoomed) requestAnimationFrame(() => area.scrollTo((area.scrollWidth - box.width) * x, (area.scrollHeight - box.height) * y));
  }

  if (!activeImage) {
    return (
      <div className="grid aspect-[4/5] w-full place-items-center bg-muted text-champagne" role="img" aria-label={`${productName}, fotografía pendiente`}>
        <JewelryArt kind={artKind} className="w-2/5" />
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:gap-4" role="group" aria-label={`Fotografías de ${productName}`}>
      <div className="relative -mx-[var(--page-gutter)] min-w-0 sm:mx-0 lg:col-start-2 lg:row-start-1">
        <ul
          ref={trackRef}
          tabIndex={several ? 0 : undefined}
          aria-label={several ? "Deslizá para ver más fotografías" : undefined}
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth) setActiveIndex(Math.round(scrollLeft / clientWidth));
          }}
          className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-muted"
        >
          {images.map((image, position) => (
            <li key={image.src} className="relative aspect-[4/5] w-full shrink-0 snap-center">
              <Image src={image.src} alt={image.alt} fill priority={position === 0} sizes="(max-width: 1024px) 100vw, 52vw" className="object-cover" />
              <button
                type="button"
                tabIndex={position === index ? 0 : -1}
                onClick={() => { setZoomed(false); dialogRef.current?.showModal(); }}
                className="absolute inset-0 cursor-zoom-in focus-visible:outline-offset-[-4px]"
                aria-label={`Ampliar fotografía ${position + 1}`}
              />
            </li>
          ))}
        </ul>
        {several ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden" aria-hidden="true">
            {images.map((image, position) => (
              <span key={image.src} className={cn("h-0.5 w-6 transition-colors", position === index ? "bg-dark" : "bg-dark/25")} />
            ))}
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite">Fotografía {index + 1} de {images.length}</p>
      </div>

      {several ? (
        <div className="hidden content-start gap-3 lg:col-start-1 lg:row-start-1 lg:grid">
          {images.map((image, position) => (
            <button
              key={image.src}
              type="button"
              onClick={() => show(position)}
              aria-label={`Ver fotografía ${position + 1}`}
              aria-current={position === index}
              className={cn("relative aspect-[4/5] overflow-hidden bg-muted transition-opacity", position === index ? "outline outline-1 outline-offset-2 outline-dark" : "opacity-65 hover:opacity-100")}
            >
              <Image src={image.src} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      <dialog ref={dialogRef} aria-label={`Fotografía ampliada de ${productName}`} className="sheet sheet--full" onClose={() => setZoomed(false)}>
        <div ref={zoomAreaRef} className={cn("min-h-0 flex-1 overscroll-contain", zoomed ? "overflow-auto" : "overflow-hidden")}>
          <div className={cn("relative", zoomed ? "h-[220%] w-[220%]" : "size-full")}>
            <Image src={activeImage.src} alt={activeImage.alt} fill sizes={zoomed ? "220vw" : "100vw"} className="object-contain" />
            <button type="button" onClick={toggleZoom} className={cn("absolute inset-0", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")} aria-label={zoomed ? "Alejar" : "Acercar"} />
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between border-t border-border px-3 pb-[env(safe-area-inset-bottom)]">
          <span className="flex min-h-14 items-center gap-2 px-2 text-sm text-muted-foreground">
            {zoomed ? <ZoomOut className="size-4 stroke-[1.4]" aria-hidden="true" /> : <ZoomIn className="size-4 stroke-[1.4]" aria-hidden="true" />}
            {zoomed ? "Tocá para alejar" : "Tocá para acercar"}
          </span>
          <div className="flex items-center">
            {several ? (
              <>
                <button type="button" onClick={() => show(index - 1)} className="grid size-11 place-items-center hover:bg-muted" aria-label="Fotografía anterior"><ChevronLeft className="size-5 stroke-[1.4]" aria-hidden="true" /></button>
                <span className="min-w-12 text-center text-sm tabular-nums">{index + 1} / {images.length}</span>
                <button type="button" onClick={() => show(index + 1)} className="grid size-11 place-items-center hover:bg-muted" aria-label="Fotografía siguiente"><ChevronRight className="size-5 stroke-[1.4]" aria-hidden="true" /></button>
              </>
            ) : null}
            <button type="button" onClick={() => dialogRef.current?.close()} className="grid size-11 place-items-center hover:bg-muted" aria-label="Cerrar"><X className="size-5 stroke-[1.4]" aria-hidden="true" /></button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export { ProductGallery };
