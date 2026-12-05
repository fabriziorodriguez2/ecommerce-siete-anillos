"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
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
  type PersistenceActionState,
} from "@/modules/persistence/actions";

type ProductFormProps = { product?: AdminProduct; categories: AdminCategory[]; externalError?: string; notice?: string };
const initialState: PersistenceActionState = {};

function ProductForm({ product, categories, externalError, notice }: ProductFormProps) {
  const minor = product ? BigInt(product.priceMinor) : 0n;
  const price = product
    ? `${minor / 100n}${minor % 100n ? `.${(minor % 100n).toString().padStart(2, "0")}` : ""}`
    : "";
  const action = product ? updateProductAction.bind(null, product.id) : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const categoryId = categories.find((category) => category.slug === product?.categorySlug)?.id ?? "";

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        title={product ? `Editar ${product.name}` : "Crear producto"}
        description={product ? "Los cambios se publican en la tienda al guardar." : "Después de crearlo vas a poder cargar las fotografías."}
      />
      {notice ? <p role="status" className="rounded-panel border border-success/30 bg-success/10 p-3 text-sm text-success">{notice}</p> : null}

      <form action={formAction} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-6">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold">Información principal</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="product-name">Nombre</FieldLabel>
                <Input id="product-name" name="name" defaultValue={product?.name ?? ""} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="product-sku">SKU</FieldLabel>
                <Input id="product-sku" name="sku" defaultValue={product?.sku ?? ""} required />
                <FieldDescription>Identificador único.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="product-slug">Slug</FieldLabel>
                <Input id="product-slug" name="slug" defaultValue={product?.slug ?? ""} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
                <FieldDescription>Parte de la URL. Si lo dejás vacío se genera desde el nombre.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="product-category">Categoría</FieldLabel>
                <select id="product-category" name="categoryId" defaultValue={categoryId} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" required>
                  <option value="" disabled>Seleccionar</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="product-material">Material</FieldLabel>
                <select id="product-material" name="material" defaultValue={product ? materialCodeFromLabel(product.material) : "SILVER_925"} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm" required>
                  {Object.entries(materialLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                </select>
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="product-description">Descripción</FieldLabel>
                <textarea id="product-description" name="description" defaultValue={product?.description ?? ""} rows={5} className="w-full rounded-panel border border-input bg-surface px-4 py-3 text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20" required />
              </Field>
            </div>
          </section>

          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div><h2 className="text-lg font-bold">Fotografías</h2><p className="mt-1 text-sm text-muted-foreground">Imágenes optimizadas y almacenadas en Cloudinary.</p></div>
              {product ? <ProductImageUploader productId={product.id} /> : <p className="text-sm text-muted-foreground">Guardá el producto antes de cargar imágenes.</p>}
            </div>

            {product?.images.length ? (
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
          </section>
        </div>

        <aside className="grid content-start gap-6 xl:sticky xl:top-28">
          <section className="rounded-panel border border-border bg-surface p-5 shadow-soft">
            <h2 className="text-lg font-bold">Precio y publicación</h2>
            <div className="mt-5 grid gap-5">
              <Field><FieldLabel htmlFor="product-price">Precio en pesos uruguayos</FieldLabel><Input id="product-price" name="price" inputMode="decimal" defaultValue={price} placeholder="1350" pattern="\d+([.,]\d{1,2})?" required /><FieldDescription>Sin puntos de miles. Para centésimos usá coma: 1350,50.</FieldDescription></Field>
              <Field><FieldLabel htmlFor="product-status">Estado</FieldLabel><select id="product-status" name="status" defaultValue={product?.status ?? "DRAFT"} className="h-12 rounded-panel border border-input bg-surface px-3 text-sm"><option value="DRAFT">Borrador</option><option value="ACTIVE">Publicado</option><option value="ARCHIVED">Archivado</option></select></Field>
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
                <Input id="product-stock" name="initialStock" type="number" inputMode="numeric" min={0} max={100000} step={1} defaultValue={0} required />
                <FieldDescription>Unidades disponibles hoy. Queda registrado como saldo inicial.</FieldDescription>
              </Field>
            )}
          </section>
          <div className="grid gap-3">
            {state.error || externalError ? <p role="alert" className="rounded-panel bg-destructive/10 p-3 text-sm text-destructive">{state.error ?? externalError}</p> : null}
            <Button type="submit" size="lg" disabled={pending}><Save /> {pending ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}</Button>
            <Button type="button" variant="ghost" asChild><Link href="/admin/productos">Cancelar</Link></Button>
            {product ? <Button type="submit" variant="destructive" formAction={deleteProductAction.bind(null, product.id)}><Trash2 /> Eliminar producto</Button> : null}
          </div>
        </aside>
      </form>
    </div>
  );
}

export { ProductForm };
