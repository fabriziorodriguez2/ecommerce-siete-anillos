"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";

import { ProductImageUploader } from "@/components/admin/product-image-uploader";
import { Button } from "@/components/ui/button";
import type { AdminProduct } from "@/modules/admin";
import { changeProductImageAction } from "@/modules/persistence/actions";

const acceptedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const maxImageBytes = 6 * 1024 * 1024;
const maxImages = 10;

type PendingImage = { id: string; file: File; previewUrl: string };

function PhotoCard({ cover, children, actions }: { cover: boolean; children: React.ReactNode; actions: React.ReactNode }) {
  return (
    <li className="min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        {children}
        {cover ? <span className="absolute left-0 top-0 bg-dark px-2 py-1 text-xs font-semibold text-dark-foreground">Portada</span> : null}
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between">{actions}</div>
    </li>
  );
}

const photoGrid = "mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4";

/** Fotos de un producto guardado: cada cambio se aplica al instante, sin tocar el resto de la ficha. */
function ProductPhotos({ product }: { product: AdminProduct }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function change(imageId: string, operation: Parameters<typeof changeProductImageAction>[2]) {
    startTransition(async () => setError((await changeProductImageAction(imageId, product.id, operation)).error));
  }

  return (
    <div>
      <ProductImageUploader productId={product.id} />
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      {product.images.length ? (
        <ul className={photoGrid} aria-busy={pending}>
          {product.images.map((image, index) => (
            <PhotoCard
              key={image.id}
              cover={index === 0}
              actions={
                <>
                  <div className="flex">
                    <Button type="button" variant="ghost" size="icon" aria-label={`Mover la foto ${index + 1} antes`} disabled={index === 0 || pending} onClick={() => change(image.id, "up")}><ArrowLeft /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Mover la foto ${index + 1} después`} disabled={index === product.images.length - 1 || pending} onClick={() => change(image.id, "down")}><ArrowRight /></Button>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Eliminar la foto ${index + 1}`} className="text-destructive" disabled={pending} onClick={() => { if (window.confirm("¿Eliminar esta fotografía? No se puede deshacer.")) change(image.id, "remove"); }}><Trash2 /></Button>
                  {index > 0 ? <Button type="button" variant="ghost" size="sm" className="w-full px-2" disabled={pending} onClick={() => change(image.id, "cover")}>Usar de portada</Button> : null}
                </>
              }
            >
              <Image src={image.src} alt={image.alt} fill sizes="220px" className="object-cover" />
            </PhotoCard>
          ))}
        </ul>
      ) : <p className="mt-5 text-sm text-muted-foreground">Sin fotografías, la tienda muestra un dibujo en su lugar.</p>}
    </div>
  );
}

/** Fotos elegidas en el alta: se suben recién cuando el producto existe. */
function PendingPhotos({ images, disabled, onChange }: { images: PendingImage[]; disabled: boolean; onChange: (images: PendingImage[]) => void }) {
  const [error, setError] = useState<string>();

  function add(files: FileList | null) {
    const incoming = Array.from(files ?? []);
    const invalid = incoming.find((file) => !acceptedImageTypes.includes(file.type) || file.size === 0 || file.size > maxImageBytes);
    if (invalid) return setError(`${invalid.name}: usá JPEG, PNG, WebP o AVIF de hasta 6 MB.`);
    if (images.length + incoming.length > maxImages) return setError(`Podés cargar hasta ${maxImages} fotografías por producto.`);
    setError(undefined);
    onChange([...images, ...incoming.map((file) => ({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) }))]);
  }

  function move(index: number, offset: -1 | 1) {
    const next = [...images];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }

  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center border border-foreground/30 px-5 text-sm font-medium hover:border-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
        Seleccionar fotos
        <input type="file" multiple accept={acceptedImageTypes.join(",")} className="sr-only" disabled={disabled} onChange={(event) => { add(event.currentTarget.files); event.currentTarget.value = ""; }} />
      </label>
      <p className="mt-3 text-sm text-muted-foreground">La primera es la portada. Hasta {maxImages} archivos JPEG, PNG, WebP o AVIF de 6 MB cada uno.</p>
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      {images.length ? (
        <ul className={photoGrid}>
          {images.map((image, index) => (
            <PhotoCard
              key={image.id}
              cover={index === 0}
              actions={
                <>
                  <div className="flex">
                    <Button type="button" variant="ghost" size="icon" aria-label={`Mover la foto ${index + 1} antes`} disabled={index === 0 || disabled} onClick={() => move(index, -1)}><ArrowLeft /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Mover la foto ${index + 1} después`} disabled={index === images.length - 1 || disabled} onClick={() => move(index, 1)}><ArrowRight /></Button>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Quitar la foto ${index + 1}`} className="text-destructive" disabled={disabled} onClick={() => { URL.revokeObjectURL(image.previewUrl); onChange(images.filter((item) => item.id !== image.id)); }}><Trash2 /></Button>
                </>
              }
            >
              {/* La vista previa usa una URL local; Cloudinary se usa recién al guardar. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.previewUrl} alt={`Vista previa ${index + 1}`} className="size-full object-cover" />
            </PhotoCard>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export { PendingPhotos, ProductPhotos, type PendingImage };
