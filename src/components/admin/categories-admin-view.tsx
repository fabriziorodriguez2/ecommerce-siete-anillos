import { FolderPlus, GripVertical, Pencil } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminTable,
  AdminTableCell,
  AdminTableContainer,
  AdminTableHead,
  AdminTableHeaderCell,
} from "@/components/admin/admin-table";
import { PersistentActionDialog } from "@/components/admin/persistent-action-dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminCategory } from "@/modules/admin";
import { createCategoryAction, deleteCategoryAction, updateCategoryAction } from "@/modules/persistence/actions";

function CategoryFields({ category }: { category?: AdminCategory }) {
  return (
    <div className="grid gap-4">
      <Field>
        <FieldLabel htmlFor={`category-name-${category?.id ?? "new"}`}>Nombre</FieldLabel>
        <Input id={`category-name-${category?.id ?? "new"}`} name="name" defaultValue={category?.name ?? ""} className="rounded-panel" required />
      </Field>
      <Field>
        <FieldLabel htmlFor={`category-description-${category?.id ?? "new"}`}>Descripción</FieldLabel>
        <textarea id={`category-description-${category?.id ?? "new"}`} name="description" defaultValue={category?.description ?? ""} rows={3} className="w-full rounded-panel border border-input bg-surface px-3 py-2 text-sm" />
      </Field>
      <Field>
        <FieldLabel htmlFor={`category-order-${category?.id ?? "new"}`}>Orden</FieldLabel>
        <Input id={`category-order-${category?.id ?? "new"}`} name="sortOrder" type="number" min="0" step="1" defaultValue={category?.sortOrder ?? 0} required />
      </Field>
      <Field>
        <FieldLabel htmlFor={`category-slug-${category?.id ?? "new"}`}>Slug</FieldLabel>
        <Input id={`category-slug-${category?.id ?? "new"}`} name="slug" defaultValue={category?.slug ?? ""} className="rounded-panel" required />
        <FieldDescription>La unicidad se validará al conectar la base.</FieldDescription>
      </Field>
      <label className="flex min-h-11 items-center gap-3 rounded-panel bg-muted px-3 text-sm font-semibold">
        <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="size-4 accent-dark" />
        Categoría activa
      </label>
    </div>
  );
}

function CategoriesAdminView({ categories, error }: { categories: AdminCategory[]; error?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AdminPageHeader
        eyebrow="Organización del catálogo"
        title="Categorías"
        description="Definí la navegación y el estado de las categorías persistidas."
        action={
          <PersistentActionDialog
            action={createCategoryAction}
            triggerLabel="Nueva categoría"
            title="Crear categoría"
            description="La categoría se guardará en el catálogo administrativo."
            confirmLabel="Crear categoría"
          >
            <CategoryFields />
          </PersistentActionDialog>
        }
      />
      {error ? <p role="alert" className="rounded-panel bg-destructive/10 p-4 text-sm text-destructive">{error}</p> : null}

      <div className="rounded-panel border border-champagne/35 bg-champagne-soft/70 p-4 text-sm leading-6 text-dark">
        <strong>Consejo:</strong> mantené pocas categorías claras. El orden se aplicará en la tienda pública cuando exista persistencia.
      </div>

      <div className="grid gap-3 md:hidden">
        {categories.map((category) => (
          <article key={category.id} className="rounded-panel border border-border bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold">{category.name}</h2>
                <p className="text-xs text-muted-foreground">/{category.slug}</p>
              </div>
              <span className="rounded-control bg-success-soft px-2.5 py-1 text-xs font-bold text-success">{category.isActive ? "Activa" : "Inactiva"}</span>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span>{category.productCount} productos</span>
              <div className="flex gap-2"><PersistentActionDialog
                action={updateCategoryAction.bind(null, category.id, category.sortOrder)}
                triggerLabel="Editar"
                title={`Editar ${category.name}`}
                description="Los cambios se validarán y guardarán en el servidor."
                confirmLabel="Guardar cambios"
                triggerVariant="ghost"
              >
                <CategoryFields category={category} />
              </PersistentActionDialog><PersistentActionDialog action={deleteCategoryAction.bind(null, category.id)} triggerLabel="Eliminar" title={`Eliminar ${category.name}`} description="Sólo se puede eliminar una categoría sin productos." confirmLabel="Eliminar" triggerVariant="destructive" /></div>
            </div>
          </article>
        ))}
      </div>

      <AdminTableContainer className="hidden md:block">
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell className="w-14">Orden</AdminTableHeaderCell>
              <AdminTableHeaderCell>Categoría</AdminTableHeaderCell>
              <AdminTableHeaderCell>Slug</AdminTableHeaderCell>
              <AdminTableHeaderCell>Productos</AdminTableHeaderCell>
              <AdminTableHeaderCell>Estado</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Acción</AdminTableHeaderCell>
            </tr>
          </AdminTableHead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id} className="hover:bg-muted/35">
                <AdminTableCell>
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <GripVertical className="size-4" aria-hidden="true" /> {category.sortOrder}
                  </span>
                </AdminTableCell>
                <AdminTableCell className="font-bold">{category.name}</AdminTableCell>
                <AdminTableCell className="font-mono text-xs text-muted-foreground">/{category.slug}</AdminTableCell>
                <AdminTableCell>{category.productCount}</AdminTableCell>
                <AdminTableCell>
                  <span className="rounded-control bg-success-soft px-2.5 py-1 text-xs font-bold text-success">{category.isActive ? "Activa" : "Inactiva"}</span>
                </AdminTableCell>
                <AdminTableCell className="text-right">
                  <div className="flex justify-end gap-2"><PersistentActionDialog
                    action={updateCategoryAction.bind(null, category.id, category.sortOrder)}
                    triggerLabel="Editar"
                    title={`Editar ${category.name}`}
                    description="Los cambios se validarán y guardarán en el servidor."
                    confirmLabel="Guardar cambios"
                    triggerVariant="ghost"
                  >
                    <CategoryFields category={category} />
                  </PersistentActionDialog><PersistentActionDialog action={deleteCategoryAction.bind(null, category.id)} triggerLabel="Eliminar" title={`Eliminar ${category.name}`} description="Sólo se puede eliminar una categoría sin productos." confirmLabel="Eliminar" triggerVariant="destructive" /></div>
                </AdminTableCell>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminTableContainer>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <FolderPlus className="size-4" aria-hidden="true" />
        <Pencil className="size-4" aria-hidden="true" />
        Las altas y ediciones quedan registradas en PostgreSQL.
      </div>
    </div>
  );
}

export { CategoriesAdminView };
