"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useMemo, useState } from "react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PersistentActionDialog } from "@/components/admin/persistent-action-dialog";
import { PendingPhotos, ProductPhotos, type PendingImage } from "@/components/admin/product-photos";
import { VariantEditor } from "@/components/admin/variant-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, Textarea } from "@/components/ui/native-select";
import type { AdminCategory, AdminCollection, AdminProduct } from "@/modules/admin";
import { draftFromProduct, draftPayload, draftProblem, stockSummary, type VariantDraft } from "@/modules/admin/variant-draft";
import { materialCodeFromLabel, materialLabels, minorToInput } from "@/modules/catalog";
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
  uploadProductImageAction,
  type PersistenceActionState,
} from "@/modules/persistence/actions";

type ProductFormProps = {
  product?: AdminProduct;
  categories: AdminCategory[];
  collections: AdminCollection[];
  externalError?: string;
  notice?: string;
  /** Recién creado con "tiene variantes": el editor abre activado. */
  startWithVariants?: boolean;
};

const initialState: PersistenceActionState = {};

const sections = [
  { id: "informacion", title: "Información general" },
  { id: "fotografias", title: "Fotografías" },
  { id: "categoria", title: "Categoría y colección" },
  { id: "precios", title: "Precios" },
  { id: "variantes", title: "Características y variantes" },
  { id: "inventario", title: "Inventario" },
  { id: "consultas", title: "Consultas por WhatsApp" },
  { id: "publicacion", title: "Visibilidad y publicación" },
] as const;

function Section({ index, description, children }: { index: number; description?: string; children: React.ReactNode }) {
  const section = sections[index];
  return (
    <section id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-24 border border-border bg-surface p-5 sm:p-7">
      <h2 id={`${section.id}-title`} className="text-lg font-semibold">{section.title}</h2>
      {description ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function CheckField({ label, description, ...input }: { label: string; description?: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 size-4 shrink-0 accent-dark" {...input} />
      <span><span className="block font-semibold">{label}</span>{description ? <span className="block text-sm leading-6 text-muted-foreground">{description}</span> : null}</span>
    </label>
  );
}

function ProductForm({ product, categories, collections, externalError, notice, startWithVariants = false }: ProductFormProps) {
  const router = useRouter();
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  // Una sola clave por ficha abierta: reintentar un guardado no duplica productos ni movimientos.
  const [operationKey] = useState(() => crypto.randomUUID());
  const [basePrice, setBasePrice] = useState(product ? minorToInput(product.priceMinor) : "");
  const [draft, setDraft] = useState<VariantDraft | null>(() => {
    if (!product) return null;
    const initial = draftFromProduct(product);
    return startWithVariants ? { ...initial, enabled: true } : initial;
  });
  const [wantsVariants, setWantsVariants] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function save(previous: PersistenceActionState, formData: FormData): Promise<PersistenceActionState> {
    if (product) return updateProductAction(product.id, previous, formData);
    const created = await createProductAction(previous, formData);
    if (!created.productId) return created;

    const failures: PendingImage[] = [];
    for (const image of pendingImages) {
      const uploadData = new FormData();
      uploadData.set("image", image.file);
      if ((await uploadProductImageAction(created.productId, uploadData)).error) failures.push(image);
    }
    if (failures.length) {
      setPendingImages(failures);
      return {
        ...created,
        error: `El producto quedó guardado, pero ${failures.length === 1 ? "una foto no se pudo subir" : `${failures.length} fotos no se pudieron subir`}. Reintentá para completar la carga.`,
      };
    }
    router.push(`/admin/productos/${created.productId}?created=${wantsVariants ? "variants" : "1"}`);
    router.refresh();
    return created;
  }
  const [state, formAction, pending] = useActionState(save, initialState);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    // Se envía a mano para que un error de validación no vacíe los campos.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (product && draft) {
      const problem = draftProblem(draft, stockSummary(product, draft));
      setLocalError(problem);
      if (problem) {
        document.getElementById("variantes")?.scrollIntoView({ block: "start" });
        return;
      }
      formData.set("variants", JSON.stringify(draftPayload(draft, operationKey)));
    } else if (wantsVariants) {
      formData.set("status", "DRAFT");
    }
    startTransition(() => formAction(formData));
  }

  const hasVariants = product ? Boolean(draft?.enabled) : wantsVariants;
  const errors = state.fieldErrors ?? {};
  const invalid = (field: string) => ({ "aria-invalid": Boolean(errors[field]), "aria-describedby": errors[field] ? `${field}-error` : undefined });
  const errorFor = (field: string) => (errors[field] ? <FieldError id={`${field}-error`}>{errors[field]}</FieldError> : null);
  const problem = localError ?? state.error ?? externalError;
  const summary = useMemo(() => (product && draft?.enabled ? stockSummary(product, draft) : null), [draft, product]);
  const saveLabel = pending ? (pendingImages.length ? "Guardando y subiendo fotos…" : "Guardando…") : product ? "Guardar cambios" : wantsVariants ? "Guardar y configurar variantes" : "Crear producto";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        title={product ? product.name : "Crear producto"}
        action={product?.status === "ACTIVE" ? <Button variant="outline" asChild><Link href={`/productos/${product.slug}`} target="_blank">Ver en la tienda</Link></Button> : undefined}
      />
      {notice ? <p role="status" className="border-l-2 border-success bg-success-soft p-4 text-sm text-success">{notice}</p> : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <form id="product-form" onSubmit={submit} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
          {!product ? <input type="hidden" name="creationKey" value={operationKey} /> : null}

          <Section index={0}>
            <div className="grid gap-5">
              <Field>
                <FieldLabel htmlFor="product-name">Nombre</FieldLabel>
                <Input id="product-name" name="name" defaultValue={product?.name} maxLength={160} required {...invalid("name")} />
                {errorFor("name")}
              </Field>
              <Field>
                <FieldLabel htmlFor="product-description">Descripción</FieldLabel>
                <Textarea id="product-description" name="description" defaultValue={product?.description} rows={5} maxLength={5000} required {...invalid("description")} />
                <FieldDescription>Contá cómo es la pieza. Los talles, largos y precios van en Características y variantes.</FieldDescription>
                {errorFor("description")}
              </Field>
              <Field>
                <FieldLabel htmlFor="product-slug">Dirección web</FieldLabel>
                <Input id="product-slug" name="slug" defaultValue={product?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Minúsculas, números y guiones" {...invalid("slug")} />
                <FieldDescription>{product ? "Si la cambiás, los enlaces que ya compartiste dejan de funcionar." : "Opcional: si la dejás vacía se arma con el nombre."}</FieldDescription>
                {errorFor("slug")}
              </Field>
            </div>
          </Section>

          <Section index={1}>
            {product ? <ProductPhotos product={product} /> : <PendingPhotos images={pendingImages} disabled={pending} onChange={setPendingImages} />}
          </Section>

          <Section index={2}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="product-category">Categoría</FieldLabel>
                <NativeSelect id="product-category" name="categoryId" defaultValue={categories.find((category) => category.slug === product?.categorySlug)?.id ?? ""} required {...invalid("categoryId")}>
                  <option value="" disabled>Seleccionar</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </NativeSelect>
                {errorFor("categoryId")}
              </Field>
              <Field>
                <FieldLabel htmlFor="product-collection">Colección</FieldLabel>
                <NativeSelect id="product-collection" name="collectionId" defaultValue={product?.collectionId ?? ""} {...invalid("collectionId")}>
                  <option value="">Sin colección</option>
                  {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
                </NativeSelect>
                {errorFor("collectionId")}
              </Field>
              <Field>
                <FieldLabel htmlFor="product-material">Material principal</FieldLabel>
                <NativeSelect id="product-material" name="material" defaultValue={product ? materialCodeFromLabel(product.material) : "SILVER_925"} required {...invalid("material")}>
                  {Object.entries(materialLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                </NativeSelect>
                {errorFor("material")}
              </Field>
            </div>
          </Section>

          <Section index={3} description={hasVariants ? "El precio base es el punto de partida de las combinaciones nuevas. La tienda muestra el precio de cada combinación." : undefined}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="product-price">{hasVariants ? "Precio base ($)" : "Precio ($)"}</FieldLabel>
                <Input id="product-price" name="price" inputMode="decimal" value={basePrice} onChange={(event) => setBasePrice(event.target.value)} placeholder="1350" pattern="\d+([.,]\d{1,2})?" title="Sólo números, sin punto de miles" required {...invalid("priceMinor")} />
                <FieldDescription>Sin puntos de miles. Para centésimos usá coma: 1350,50.</FieldDescription>
                {errorFor("priceMinor")}
              </Field>
              <Field>
                <FieldLabel htmlFor="product-compare">Precio anterior ($)</FieldLabel>
                <Input id="product-compare" name="compareAtPrice" inputMode="decimal" defaultValue={product?.compareAtPriceMinor ? minorToInput(product.compareAtPriceMinor) : ""} pattern="\d+([.,]\d{1,2})?" title="Sólo números, sin punto de miles" {...invalid("compareAtPriceMinor")} />
                <FieldDescription>Opcional. Aparece tachado junto al precio.</FieldDescription>
                {errorFor("compareAtPriceMinor")}
              </Field>
            </div>
          </Section>

          <Section index={4}>
            {product && draft ? (
              <VariantEditor product={product} draft={draft} basePrice={basePrice} onChange={(update) => { setLocalError(null); setDraft((current) => (current ? update(current) : current)); }} />
            ) : (
              <CheckField label="Este producto tiene variantes" description="Talles, largos, colores u otras opciones con precio y stock propios. Se guarda como borrador y las configurás en el paso siguiente." checked={wantsVariants} onChange={(event) => setWantsVariants(event.target.checked)} />
            )}
          </Section>

          <Section index={5}>
            {!product ? (
              <Field className="max-w-xs">
                <FieldLabel htmlFor="product-stock">{wantsVariants ? "Unidades totales" : "Stock inicial"}</FieldLabel>
                <Input id="product-stock" name="initialStock" type="number" inputMode="numeric" min={0} max={100000} step={1} defaultValue={0} required {...invalid("initialStock")} />
                <FieldDescription>{wantsVariants ? "Después las repartís entre las combinaciones." : "Unidades disponibles hoy."}</FieldDescription>
                {errorFor("initialStock")}
              </Field>
            ) : (
              <div className="grid gap-4 text-sm leading-6">
                {summary && draft ? (
                  <dl className="flex flex-wrap gap-x-12 gap-y-4">
                    <div><dt className="text-muted-foreground">En combinaciones</dt><dd className="text-2xl font-semibold tabular-nums">{draft.variants.reduce((total, variant) => total + (Number(variant.stock) || 0), 0)}</dd></div>
                    <div><dt className="text-muted-foreground">Sin asignar</dt><dd className="text-2xl font-semibold tabular-nums">{summary.remaining}</dd></div>
                  </dl>
                ) : <p><span className="text-2xl font-semibold tabular-nums">{product.hasVariants ? product.totalStock : product.stockOnHand}</span> {product.totalStock === 0 ? "unidades: se muestra como agotado" : "unidades"}</p>}
                <p className="text-muted-foreground">{summary ? "El stock de cada combinación se edita en la tabla de variantes." : "Los cambios de stock se registran con su motivo desde Inventario."} El stock se descuenta sólo cuando confirmás un pedido.</p>
                <Button variant="outline" className="w-fit" asChild><Link href="/admin/inventario">Ir a Inventario</Link></Button>
              </div>
            )}
          </Section>

          <Section index={6}>
            <div className="grid gap-5">
              <CheckField name="inquiryEnabled" defaultChecked={product?.inquiryEnabled ?? true} label="Mostrar enlaces de consulta" description="Incluye “¿No encontrás tu medida?”, “¿Buscás otro largo?” y las opciones a consultar." />
              <Field>
                <FieldLabel htmlFor="product-inquiry">Mensaje de consulta general</FieldLabel>
                <Textarea id="product-inquiry" name="inquiryMessage" defaultValue={product?.inquiryMessage} rows={2} maxLength={300} placeholder="Quería hacerles una consulta sobre esta pieza." {...invalid("inquiryMessage")} />
                <FieldDescription>Opcional. El saludo, el nombre del producto, lo elegido y el enlace se agregan solos.</FieldDescription>
                {errorFor("inquiryMessage")}
              </Field>
            </div>
          </Section>

          <Section index={7}>
            <div className="grid gap-5">
              <Field className="max-w-xs">
                <FieldLabel htmlFor="product-status">Estado</FieldLabel>
                <NativeSelect id="product-status" name="status" defaultValue={product?.status ?? "DRAFT"} disabled={!product && wantsVariants} {...invalid("status")}>
                  <option value="DRAFT">Borrador</option>
                  <option value="ACTIVE">Publicado</option>
                  <option value="ARCHIVED">Archivado</option>
                </NativeSelect>
                <FieldDescription>{!product && wantsVariants ? "Se publica después de configurar las variantes." : "Sólo los publicados aparecen en la tienda."}</FieldDescription>
                {errorFor("status")}
              </Field>
              <CheckField name="featured" defaultChecked={product?.featured} label="Mostrar en Destacados" description="Aparece en la página de inicio." />
            </div>
          </Section>
        </form>

        {/* En móvil el guardado queda siempre a mano; en escritorio acompaña al índice. */}
        <aside className="sticky bottom-0 z-20 -mx-4 grid gap-4 border-t border-border bg-surface p-4 sm:-mx-6 sm:px-6 xl:bottom-auto xl:top-24 xl:mx-0 xl:border xl:p-5">
          <nav aria-label="Secciones de la ficha" className="hidden xl:block">
            <ol className="grid text-sm">
              {sections.map((section) => <li key={section.id}><a href={`#${section.id}`} className="flex min-h-9 items-center text-muted-foreground hover:text-foreground">{section.title}</a></li>)}
            </ol>
          </nav>
          {problem ? <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">{problem}</p> : null}
          <div className="flex gap-2 xl:grid">
            <Button type="submit" form="product-form" size="lg" className="flex-1 px-4" disabled={pending}>{saveLabel}</Button>
            <Button type="button" variant="ghost" size="lg" className="px-4" asChild><Link href="/admin/productos">Volver</Link></Button>
          </div>
        </aside>
      </div>

      {product ? (
        <div><PersistentActionDialog
          action={deleteProductAction.bind(null, product.id)}
          triggerLabel="Eliminar producto"
          title={`Eliminar ${product.name}`}
          description="Se borran la ficha y sus fotografías. Si tiene pedidos o movimientos de stock no se puede eliminar: archivalo."
          confirmLabel="Eliminar definitivamente"
          triggerVariant="ghost"
        /></div>
      ) : null}
    </div>
  );
}

export { ProductForm };
