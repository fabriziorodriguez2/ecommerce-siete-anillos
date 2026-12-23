import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PersistentActionDialog } from "@/components/admin/persistent-action-dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { AdminCategory } from "@/modules/admin";
import {
  createCategoryAction,
  deleteCategoryAction,
  deleteCollectionAction,
  saveCollectionAction,
  updateCategoryAction,
} from "@/modules/persistence/actions";

type Kind = "category" | "collection";

const copy = {
  category: {
    title: "Categorías",
    description: "Organizan el menú y el catálogo. En la tienda aparecen sólo las que tienen productos publicados.",
    create: "Nueva categoría",
    singular: "la categoría",
    empty: "Todavía no hay categorías.",
    path: "/categorias/",
  },
  collection: {
    title: "Colecciones",
    description: "Agrupan piezas de distintas categorías bajo una misma idea. Un producto se suma a una colección desde su ficha.",
    create: "Nueva colección",
    singular: "la colección",
    empty: "Todavía no hay colecciones. La sección aparece en la tienda cuando una tenga productos publicados.",
    path: "/colecciones/",
  },
} as const;

function GroupFields({ item }: { item?: AdminCategory }) {
  const id = item?.id ?? "new";
  return (
    <div className="grid gap-4">
      <Field>
        <FieldLabel htmlFor={`group-name-${id}`}>Nombre</FieldLabel>
        <Input id={`group-name-${id}`} name="name" defaultValue={item?.name} maxLength={100} required />
      </Field>
      <Field>
        <FieldLabel htmlFor={`group-description-${id}`}>Descripción</FieldLabel>
        <Textarea id={`group-description-${id}`} name="description" defaultValue={item?.description} rows={3} maxLength={2000} />
        <FieldDescription>Opcional. Se muestra bajo el título en la tienda.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`group-order-${id}`}>Orden</FieldLabel>
        <Input id={`group-order-${id}`} name="sortOrder" type="number" min="0" step="1" defaultValue={item?.sortOrder ?? 0} required />
        <FieldDescription>Los números más bajos aparecen primero.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`group-slug-${id}`}>Dirección web</FieldLabel>
        <Input id={`group-slug-${id}`} name="slug" defaultValue={item?.slug} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Minúsculas, números y guiones" />
        <FieldDescription>Si la dejás vacía se arma con el nombre.</FieldDescription>
      </Field>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input type="checkbox" name="isActive" defaultChecked={item?.isActive ?? true} className="size-4 accent-dark" />
        Visible en la tienda
      </label>
    </div>
  );
}

function CategoriesAdminView({ items, error, kind = "category" }: { items: AdminCategory[]; error?: string; kind?: Kind }) {
  const text = copy[kind];
  const isCollection = kind === "collection";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        title={text.title}
        description={text.description}
        action={
          <PersistentActionDialog action={isCollection ? saveCollectionAction.bind(null, null) : createCategoryAction} triggerLabel={text.create} title={text.create} description="Podés cambiar estos datos cuando quieras." confirmLabel="Guardar" triggerVariant="default">
            <GroupFields />
          </PersistentActionDialog>
        }
      />
      {error ? <p role="alert" className="border-l-2 border-destructive bg-destructive/10 p-4 text-sm text-destructive">{error}</p> : null}
      {items.length ? (
        <ul className="border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id} className="grid gap-x-6 gap-y-3 border-b border-border px-4 py-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
              <div className="min-w-0">
                <h3 className="font-semibold">{item.name} {item.isActive ? null : <span className="ml-2 text-sm font-normal text-muted-foreground">Oculta</span>}</h3>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{item.productCount} {item.productCount === 1 ? "producto" : "productos"} · Orden {item.sortOrder} · {text.path}{item.slug}</p>
              </div>
              <div className={cn("-ml-4 flex sm:ml-0")}>
                <PersistentActionDialog action={isCollection ? saveCollectionAction.bind(null, item.id) : updateCategoryAction.bind(null, item.id, item.sortOrder)} triggerLabel="Editar" title={`Editar ${item.name}`} description="Los cambios se ven en la tienda al guardar." confirmLabel="Guardar cambios" triggerVariant="ghost">
                  <GroupFields item={item} />
                </PersistentActionDialog>
                <PersistentActionDialog action={isCollection ? deleteCollectionAction.bind(null, item.id) : deleteCategoryAction.bind(null, item.id)} triggerLabel="Eliminar" title={`Eliminar ${item.name}`} description={`Sólo se puede eliminar ${text.singular} si no tiene productos.`} confirmLabel="Eliminar" triggerVariant="ghost" />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="border border-border bg-surface p-6 text-sm text-muted-foreground">{text.empty}</p>}
    </div>
  );
}

export { CategoriesAdminView };
