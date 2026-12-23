"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { ProductGrid } from "@/components/catalog/product-grid";
import { Swatch } from "@/components/catalog/swatch";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  emptyFilters,
  filterCatalog,
  materialCodeFromLabel,
  parseFilters,
  serializeFilters,
  type CatalogFacets,
  type CatalogFilters,
  type CatalogItem,
  type SortOrder,
} from "@/modules/catalog";

type CatalogExperienceProps = {
  items: CatalogItem[];
  facets: CatalogFacets;
  /** Categoría o colección fija: la página ya define ese recorte. */
  lockCategory?: boolean;
};

const sortLabels: Record<SortOrder, string> = {
  featured: "Destacados",
  newest: "Más recientes",
  "price-asc": "Menor precio",
  "price-desc": "Mayor precio",
};

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

const FILTERS_EVENT = "catalog-filters";

function subscribeToSearch(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(FILTERS_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(FILTERS_EVENT, onChange);
  };
}

const checkRow = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";

function CatalogExperience({ items, facets, lockCategory = false }: CatalogExperienceProps) {
  const searchParams = useSearchParams();
  const sheetRef = useRef<HTMLDialogElement>(null);
  // La URL es la única fuente de los filtros: se comparten, sobreviven a recargar y vuelven con "atrás".
  // Se lee directo del navegador porque `useSearchParams` llega un instante después y haría saltar los campos.
  const search = useSyncExternalStore(subscribeToSearch, () => window.location.search, () => `?${searchParams}`);
  const filters = useMemo(() => {
    const parsed = parseFilters(new URLSearchParams(search), facets.materials, materialCodeFromLabel);
    return lockCategory ? { ...parsed, category: "" } : parsed;
  }, [facets.materials, lockCategory, search]);
  const [query, setQuery] = useState(filters.query);
  const [syncedQuery, setSyncedQuery] = useState(filters.query);
  if (syncedQuery !== filters.query) {
    setSyncedQuery(filters.query);
    if (query.trim() !== filters.query) setQuery(filters.query);
  }

  const deferredFilters = useDeferredValue(filters);
  const visibleItems = useMemo(() => filterCatalog(items, deferredFilters), [deferredFilters, items]);

  function apply(changes: Partial<CatalogFilters>) {
    // Lee la URL vigente: dos cambios seguidos no se pisan aunque React no haya vuelto a renderizar.
    const current = parseFilters(new URLSearchParams(window.location.search), facets.materials, materialCodeFromLabel);
    const search = serializeFilters({ ...current, ...changes }, materialCodeFromLabel);
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
    window.dispatchEvent(new Event(FILTERS_EVENT));
  }

  function clear() {
    setQuery("");
    apply({ ...emptyFilters, sort: filters.sort });
  }

  const categoryName = facets.categories.find((category) => category.slug === filters.category)?.name;
  const activeChips: { label: string; remove: Partial<CatalogFilters> }[] = [
    ...(filters.query ? [{ label: `“${filters.query}”`, remove: { query: "" } }] : []),
    ...(categoryName ? [{ label: categoryName, remove: { category: "" } }] : []),
    ...filters.materials.map((material) => ({ label: material, remove: { materials: filters.materials.filter((item) => item !== material) } })),
    ...filters.sizes.map((size) => ({ label: `Talle ${size}`, remove: { sizes: filters.sizes.filter((item) => item !== size) } })),
    ...filters.colors.map((color) => ({ label: color, remove: { colors: filters.colors.filter((item) => item !== color) } })),
    ...(filters.minPrice ? [{ label: `Desde $ ${filters.minPrice}`, remove: { minPrice: "" } }] : []),
    ...(filters.maxPrice ? [{ label: `Hasta $ ${filters.maxPrice}`, remove: { maxPrice: "" } }] : []),
    ...(filters.availableOnly ? [{ label: "Disponibles", remove: { availableOnly: false } }] : []),
  ];
  const count = `${visibleItems.length} ${visibleItems.length === 1 ? "pieza" : "piezas"}`;

  return (
    <div>
      <div className="sticky top-[var(--header-height)] z-30 -mx-[var(--page-gutter)] flex items-center justify-between gap-3 border-y border-border bg-background px-[var(--page-gutter)]">
        <button type="button" className="-ml-2 inline-flex min-h-13 items-center gap-2.5 px-2 text-sm" onClick={() => sheetRef.current?.showModal()}>
          <SlidersHorizontal className="size-4 stroke-[1.4]" aria-hidden="true" />
          Filtrar{activeChips.length ? ` (${activeChips.length})` : ""}
        </button>
        <p className="hidden text-sm text-muted-foreground sm:block" aria-live="polite">{count}</p>
        <label className="flex min-h-13 items-center gap-1 text-sm">
          <span className="sr-only sm:not-sr-only sm:text-muted-foreground">Ordenar</span>
          <select
            value={filters.sort}
            onChange={(event) => apply({ sort: event.target.value as SortOrder })}
            className="min-h-11 cursor-pointer bg-transparent px-1 text-base sm:text-sm"
          >
            {Object.entries(sortLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-4">
        <p className="mr-2 text-sm text-muted-foreground sm:hidden">{count}</p>
        {activeChips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => { if ("query" in chip.remove) setQuery(""); apply(chip.remove); }}
            aria-label={`Quitar filtro ${chip.label}`}
            className="inline-flex min-h-11 items-center gap-2 border border-border px-3 text-sm transition-colors hover:border-foreground"
          >
            {chip.label}
            <X className="size-3.5 stroke-[1.4]" aria-hidden="true" />
          </button>
        ))}
        {activeChips.length ? <button type="button" onClick={clear} className="link-underline min-h-11 px-2 text-sm">Limpiar filtros</button> : null}
      </div>

      <div className="pt-2 sm:pt-4">
        {visibleItems.length ? (
          <ProductGrid items={visibleItems} priorityCount={4} />
        ) : items.length ? (
          <EmptyState
            title="No encontramos piezas con esos filtros"
            description="Probá quitando alguno o buscando con otra palabra."
            action={<Button variant="outline" onClick={clear}>Limpiar filtros</Button>}
          />
        ) : (
          <EmptyState title="Todavía no hay piezas publicadas acá" description="Mientras tanto podés recorrer el resto del catálogo." />
        )}
      </div>

      <Sheet
        ref={sheetRef}
        side="left"
        title="Filtrar"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" className="px-3" onClick={clear}>Limpiar</Button>
            <Button size="lg" className="px-3" onClick={() => sheetRef.current?.close()}>Ver {count}</Button>
          </div>
        }
      >
        <div className="grid gap-9">
          <div className="grid gap-2">
            <FieldLabel htmlFor="catalog-search">Buscar productos</FieldLabel>
            <Input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); apply({ query: event.target.value }); }}
              placeholder="Nombre o descripción"
            />
          </div>

          {!lockCategory && facets.categories.length > 1 ? (
            <fieldset>
              <legend className="text-sm font-semibold">Categoría</legend>
              <div className="mt-2 grid grid-cols-2 gap-x-4">
                {[{ slug: "", name: "Todas" }, ...facets.categories].map((category) => (
                  <label key={category.slug} className={checkRow}>
                    <input type="radio" name="categoria" checked={filters.category === category.slug} onChange={() => apply({ category: category.slug })} className="size-4 accent-dark" />
                    {category.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {facets.sizes.length ? (
            <fieldset>
              <legend className="text-sm font-semibold">Talle de anillo</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {facets.sizes.map((size) => (
                  <label key={size} className="relative cursor-pointer">
                    <input type="checkbox" checked={filters.sizes.includes(size)} onChange={() => apply({ sizes: toggle(filters.sizes, size) })} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
                    <span className="grid h-11 min-w-11 place-items-center rounded-full border border-input px-3 text-sm tabular-nums peer-checked:border-dark peer-checked:bg-dark peer-checked:text-dark-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">{size}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {facets.colors.length ? (
            <fieldset>
              <legend className="text-sm font-semibold">Piedra y color</legend>
              <div className="mt-2 grid grid-cols-2 gap-x-4">
                {facets.colors.map((color) => (
                  <label key={color.label} className={checkRow}>
                    <input type="checkbox" checked={filters.colors.includes(color.label)} onChange={() => apply({ colors: toggle(filters.colors, color.label) })} className="size-4 shrink-0 accent-dark" />
                    <Swatch {...color} className="size-5 shrink-0" />
                    {color.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {facets.materials.length > 1 ? (
            <fieldset>
              <legend className="text-sm font-semibold">Material</legend>
              <div className="mt-2 grid grid-cols-2 gap-x-4">
                {facets.materials.map((material) => (
                  <label key={material} className={checkRow}>
                    <input type="checkbox" checked={filters.materials.includes(material)} onChange={() => apply({ materials: toggle(filters.materials, material) })} className="size-4 accent-dark" />
                    {material}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <fieldset>
            <legend className="text-sm font-semibold">Precio en pesos</legend>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {([["minPrice", "Desde"], ["maxPrice", "Hasta"]] as const).map(([key, label]) => (
                <label key={key} className="grid gap-1 text-sm text-muted-foreground">
                  {label}
                  <Input type="text" inputMode="numeric" value={filters[key]} onChange={(event) => apply({ [key]: event.target.value.replace(/\D/g, "").slice(0, 9) })} />
                </label>
              ))}
            </div>
          </fieldset>

          <label className={checkRow}>
            <input type="checkbox" checked={filters.availableOnly} onChange={(event) => apply({ availableOnly: event.target.checked })} className="size-4 accent-dark" />
            Sólo disponibles
          </label>
        </div>
      </Sheet>
    </div>
  );
}

export { CatalogExperience };
