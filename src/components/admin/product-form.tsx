"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Info, Save, Trash2 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProductImageUploader } from "@/components/admin/product-image-uploader";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminCategory, AdminProduct } from "@/modules/admin";
import { materialCodeFromLabel, materialLabels } from "@/modules/catalog";
import {
  createProductAction,
  deleteProductAction,
  moveProductImageAction,
  removeProductImageAction,
  setProductCoverImageAction,
  updateProductAction,
  uploadProductImageAction,
  type PersistenceActionState,
} from "@/modules/persistence/actions";

type ProductFormProps = { product?: AdminProduct; categories: AdminCategory[]; externalError?: string; notice?: string };
const initialState: PersistenceActionState = {};
const acceptedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const maxImageBytes = 6 * 1024 * 1024;
type PendingImage = { id: string; file: File; previewUrl: string };

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="text-sm text-destructive">{message}</p> : null;
}

function ProductForm({ product, categories, externalError, notice }: ProductFormProps) {
  const router = useRouter();
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [imageSelectionError, setImageSelectionError] = useState<string>();
  const [creationKey] = useState(() => crypto.randomUUID());
  const minor = product ? BigInt(product.priceMinor) : 0n;
  const price = product
    ? `${minor / 100n}${minor % 100n ? `.${(minor % 100n).toString().padStart(2, "0")}` : ""}`
    : "";
  const action = useCallback(async (previous: PersistenceActionState, formData: FormData) => {
    if (product) return updateProductAction(product.id, previous, formData);

    const created = await createProductAction(previous, formData);
    if (!created.productId) return created;

    const failures: PendingImage[] = [];
    for (const image of pendingImages) {
      const uploadData = new FormData();
      uploadData.set("image", image.file);
      const result = await uploadProductImageAction(created.productId, uploadData);
      if (result.error) failures.push(image);
    }
    if (failures.length) {
      setPendingImages(failures);
      return {
        ...created,
        error: `El producto quedó guardado, pero ${failures.length === 1 ? "una foto no se pudo subir" : `${failures.length} fotos no se pudieron subir`}. Reintentá para completar la carga.`,
      };
    }

    router.push(`/admin/productos/${created.productId}?created=1`);
    router.refresh();
    return created;
  }, [pendingImages, product, router]);
  const [state, formAction, pending] = useActionState(action, initialState);
  const categoryId = categories.find((category) => category.slug === product?.categorySlug)?.id ?? "";

  function addImages(files: FileList | null) {
    const incoming = Array.from(files ?? []);
    const invalid = incoming.find((file) => !acceptedImageTypes.includes(file.type) || file.size === 0 || file.size > maxImageBytes);
    if (invalid) {
      setImageSelectionError(`${invalid.name}: usá JPEG, PNG, WebP o AVIF de hasta 6 MB.`);
      return;
    }
    if (pendingImages.length + incoming.length > 10) {
      setImageSelectionError("Podés cargar hasta 10 fotografías por producto.");
      return;
    }
    setImageSelectionError(undefined);
    setPendingImages((current) => [
      ...current,
      ...incoming.map((file) => ({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) })),
    ]);
  }

  function removePendingImage(id: string) {
    setPendingImages((current) => {
      const removed = current.find((image) => image.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((image) => image.id !== id);
    });
  }

  function movePendingImage(index: number, offset: -1 | 1) {
    setPendingImages((current) => {
      const next = [...current];
      const target = index + offset;
      if (!next[index] || target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        title={product ? `Editar ${product.name}` : "Crear producto"}
        description={product ? "Los cambios se publican en la tienda al guardar." : "Completá la ficha y sus fotografías en un único paso."}
      />
      {notice ? <p role="status" className="rounded-panel border border-success/30 bg-success/10 p-3 text-sm text-success">{notice}</p> : null}

      <form action={formAction} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {!product ? <input type="hidden" name="creationKey" value={creationKey} /> : null}
        <div className="grid gap-6">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold">Información principal</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="product-name">Nombre</FieldLabel>
                <Input id="product-name" name="name" defaultValue={product?.name ?? ""} required aria-invalid={Boolean(state.fieldErrors?.name)} aria-describedby={state.fieldErrors?.name ? "product-name-error" : undefined} />
                <FieldError id="product-name-error" message={state.fieldErrors?.name} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="product-slug">Slug</FieldLabel>
                <Input id="product-slug" name="slug" defaultValue={product?.slug ?? ""} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-invalid={Boolean(state.fieldErrors?.slug)} aria-describedby={state.fieldErrors?.slug ? "product-slug-error" : undefined} />
                <FieldDescription>Parte de la URL. Si lo dejás vacío se genera desde el nombre.</FieldDescription>
                <FieldError id="product-slug-error" message={state.fieldErrors?.slug} />
              </Field>
              <Field>
                <FieldLabel htmlFor="product-category">Categoría</FieldLabel>
                <select id="product-category" name="categoryId" defaultValue={categoryId} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" required aria-invalid={Boolean(state.fieldErrors?.categoryId)} aria-describedby={state.fieldErrors?.categoryId ? "product-category-error" : undefined}>
                  <option value="" disabled>Seleccionar</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <FieldError id="product-category-error" message={state.fieldErrors?.categoryId} />
              </Field>
              <Field>
                <FieldLabel htmlFor="product-material">Material</FieldLabel>
                <select id="product-material" name="material" defaultValue={product ? materialCodeFromLabel(product.material) : "SILVER_925"} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" required aria-invalid={Boolean(state.fieldErrors?.material)} aria-describedby={state.fieldErrors?.material ? "product-material-error" : undefined}>
                  {Object.entries(materialLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                </select>
                <FieldError id="product-material-error" message={state.fieldErrors?.material} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="product-description">Descripción</FieldLabel>
                <textarea id="product-description" name="description" defaultValue={product?.description ?? ""} rows={5} className="w-full rounded-panel border border-input bg-surface px-4 py-3 text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20" required aria-invalid={Boolean(state.fieldErrors?.description)} aria-describedby={state.fieldErrors?.description ? "product-description-error" : undefined} />
                <FieldError id="product-description-error" message={state.fieldErrors?.description} />
              </Field>
            </div>
          </section>

          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div><h2 className="text-lg font-bold">Fotografías</h2><p className="mt-1 text-sm text-muted-foreground">Imágenes optimizadas y almacenadas en Cloudinary.</p></div>
              {product ? <ProductImageUploader productId={product.id} /> : (
                <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 text-sm font-bold hover:bg-muted">
                  <ImagePlus className="size-4" aria-hidden="true" /> Seleccionar fotos
                  <input
                    type="file"
                    multiple
                    accept={acceptedImageTypes.join(",")}
                    className="sr-only"
                    disabled={pending}
                    onChange={(event) => {
                      addImages(event.currentTarget.files);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              )}
            </div>

            {!product && pendingImages.length ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {pendingImages.map((image, index) => (
                  <div key={image.id} className="rounded-panel border border-border bg-muted p-2">
                    <div className="relative aspect-square overflow-hidden rounded-panel bg-surface">
                      {/* La vista previa usa una URL local; Cloudinary se usa recién al guardar. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.previewUrl} alt={`Vista previa ${index + 1}`} className="size-full object-cover" />
                      {index === 0 ? <span className="absolute left-2 top-2 rounded-control bg-dark px-2 py-1 text-xs font-bold text-white">Portada</span> : null}
                    </div>
                    <p className="mt-2 truncate text-xs" title={image.file.name}>{image.file.name}</p>
                    <div className="mt-2 grid grid-cols-3 gap-1">
                      <Button type="button" variant="ghost" size="sm" disabled={index === 0 || pending} onClick={() => movePendingImage(index, -1)}>Antes</Button>
                      <Button type="button" variant="ghost" size="sm" disabled={index === pendingImages.length - 1 || pending} onClick={() => movePendingImage(index, 1)}>Después</Button>
                      <Button type="button" variant="ghost" size="sm" className="text-destructive" disabled={pending} onClick={() => removePendingImage(image.id)}>Quitar</Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : product?.images.length ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {product.images.map((image, index) => (
                  <div key={image.id} className="rounded-panel border border-border bg-muted p-2">
                    <div className="relative aspect-square overflow-hidden rounded-panel bg-surface">
                      <Image src={image.src} alt={image.alt} fill sizes="200px" className="object-cover" />
                      {index === 0 ? <span className="absolute left-2 top-2 rounded-control bg-dark px-2 py-1 text-xs font-bold text-white">Portada</span> : null}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      {index === 0 ? (
                        <span className="text-xs text-muted-foreground">Imagen 1</span>
                      ) : (
                        <Button type="submit" variant="ghost" size="sm" className="-ml-2 px-2 text-xs" formAction={setProductCoverImageAction.bind(null, image.id, product.id)}>Usar de portada</Button>
                      )}
                      <div className="flex">
                        <Button type="submit" variant="ghost" size="icon" aria-label="Mover a la izquierda" disabled={index === 0} formAction={moveProductImageAction.bind(null, image.id, product.id, "up")}><ArrowLeft /></Button>
                        <Button type="submit" variant="ghost" size="icon" aria-label="Mover a la derecha" disabled={index === product.images.length - 1} formAction={moveProductImageAction.bind(null, image.id, product.id, "down")}><ArrowRight /></Button>
                        <Button type="submit" variant="ghost" size="icon" aria-label="Eliminar imagen" className="text-destructive" formAction={removeProductImageAction.bind(null, image.id, product.id)}><Trash2 /></Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 grid min-h-40 place-items-center rounded-panel border border-dashed border-border bg-muted/50 p-6 text-center">
                <div><ImagePlus className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm font-bold">Todavía no hay imágenes</p></div>
              </div>
            )}
            {!product ? <p className="mt-3 text-xs text-muted-foreground">La primera foto será la portada. Hasta 10 archivos JPEG, PNG, WebP o AVIF de 6 MB cada uno.</p> : null}
            {imageSelectionError ? <p role="alert" className="mt-3 text-sm text-destructive">{imageSelectionError}</p> : null}
          </section>
        </div>

        <aside className="grid content-start gap-6 xl:sticky xl:top-28">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <h2 className="text-lg font-bold">Precio y publicación</h2>
            <div className="mt-5 grid gap-5">
              <Field><FieldLabel htmlFor="product-price">Precio en pesos uruguayos</FieldLabel><Input id="product-price" name="price" inputMode="decimal" defaultValue={price} placeholder="1350" pattern="\d+([.,]\d{1,2})?" required aria-invalid={Boolean(state.fieldErrors?.priceMinor)} aria-describedby={state.fieldErrors?.priceMinor ? "product-price-error" : undefined} /><FieldDescription>Sin puntos de miles. Para centésimos usá coma: 1350,50.</FieldDescription><FieldError id="product-price-error" message={state.fieldErrors?.priceMinor} /></Field>
              <Field><FieldLabel htmlFor="product-status">Estado</FieldLabel><select id="product-status" name="status" defaultValue={product?.status ?? "DRAFT"} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" aria-invalid={Boolean(state.fieldErrors?.status)} aria-describedby={state.fieldErrors?.status ? "product-status-error" : undefined}><option value="DRAFT">Borrador</option><option value="ACTIVE">Publicado</option><option value="ARCHIVED">Archivado</option></select><FieldError id="product-status-error" message={state.fieldErrors?.status} /></Field>
              <label className="flex min-h-11 items-center gap-3 rounded-panel bg-muted px-3 text-sm font-semibold"><input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} className="size-4 accent-dark" />Mostrar como destacado</label>
            </div>
          </section>
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <h2 className="text-lg font-bold">Stock</h2>
            {product ? (
              <>
                <p className="mt-3 text-sm"><span className="text-2xl font-bold tabular-nums">{product.stockOnHand}</span> unidades{product.stockOnHand === 0 ? " · se muestra como agotado" : ""}</p>
                <div className="mt-3 flex gap-3 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><p>Los cambios de stock se hacen desde Inventario y quedan registrados.</p></div>
                <Button variant="outline" className="mt-4 w-full" asChild><Link href="/admin/inventario">Ajustar en Inventario</Link></Button>
              </>
            ) : (
              <Field className="mt-5">
                <FieldLabel htmlFor="product-stock">Stock inicial</FieldLabel>
                <Input id="product-stock" name="initialStock" type="number" inputMode="numeric" min={0} max={100000} step={1} defaultValue={0} required aria-invalid={Boolean(state.fieldErrors?.initialStock)} aria-describedby={state.fieldErrors?.initialStock ? "product-stock-error" : undefined} />
                <FieldDescription>Unidades disponibles hoy. Queda registrado como saldo inicial.</FieldDescription>
                <FieldError id="product-stock-error" message={state.fieldErrors?.initialStock} />
              </Field>
            )}
          </section>
          <div className="grid gap-3">
            {state.error || externalError ? <p role="alert" className="rounded-panel bg-destructive/10 p-3 text-sm text-destructive">{state.error ?? externalError}</p> : null}
            <Button type="submit" size="lg" disabled={pending}><Save /> {pending ? (pendingImages.length ? "Guardando y subiendo fotos…" : "Guardando…") : product ? "Guardar cambios" : "Crear producto"}</Button>
            <Button type="button" variant="ghost" asChild><Link href="/admin/productos">Cancelar</Link></Button>
            {product ? <Button type="submit" variant="destructive" formAction={deleteProductAction.bind(null, product.id)}><Trash2 /> Eliminar producto</Button> : null}
          </div>
        </aside>
      </form>
    </div>
  );
}

export { ProductForm };
