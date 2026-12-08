"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { ProductGrid } from "@/components/catalog/product-grid";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { materialCodeFromLabel, type Category, type Material, type Product } from "@/modules/catalog";

type PriceRange = "all" | "under-3000" | "3000-4000" | "over-4000";
type SortOrder = "featured" | "newest" | "price-asc" | "price-desc";

type CatalogExperienceProps = {
  products: Product[];
  categories: Category[];
  materials: Material[];
  initialCategory?: string;
  initialQuery?: string;
  lockCategory?: boolean;
  initialMaterials?: Material[];
  initialPrice?: PriceRange;
  initialSort?: SortOrder;
  initialAvailableOnly?: boolean;
};

function CatalogExperience({
  products,
  categories,
  materials,
  initialCategory = "all",
  initialQuery = "",
  lockCategory = false,
  initialMaterials = [],
  initialPrice = "all",
  initialSort = "featured",
  initialAvailableOnly = false,
}: CatalogExperienceProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [selectedMaterials, setSelectedMaterials] = useState<Material[]>(initialMaterials);
  const [priceRange, setPriceRange] = useState<PriceRange>(initialPrice);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSort);
  const [availableOnly, setAvailableOnly] = useState(initialAvailableOnly);
  const [showFilters, setShowFilters] = useState(false);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");

    return [...products]
      .filter((product) => category === "all" || product.categorySlug === category)
      .filter(
        (product) =>
          !normalizedQuery ||
          product.name.toLocaleLowerCase("es").includes(normalizedQuery) ||
          product.description.toLocaleLowerCase("es").includes(normalizedQuery),
      )
      .filter(
        (product) => selectedMaterials.length === 0 || selectedMaterials.includes(product.material),
      )
      .filter((product) => !availableOnly || product.availability === "available")
      .filter((product) => {
        const price = BigInt(product.priceMinor);
        if (priceRange === "under-3000") return price < 300000n;
        if (priceRange === "3000-4000") return price >= 300000n && price <= 400000n;
        if (priceRange === "over-4000") return price > 400000n;
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === "newest") return Number(b.isNew) - Number(a.isNew);
        if (sortOrder === "price-asc") {
          const difference = BigInt(a.priceMinor) - BigInt(b.priceMinor);
          return difference < 0n ? -1 : difference > 0n ? 1 : 0;
        }
        if (sortOrder === "price-desc") {
          const difference = BigInt(b.priceMinor) - BigInt(a.priceMinor);
          return difference < 0n ? -1 : difference > 0n ? 1 : 0;
        }
        return Number(b.featured) - Number(a.featured);
      });
  }, [availableOnly, category, priceRange, products, query, selectedMaterials, sortOrder]);

  function toggleMaterial(material: Material) {
    setSelectedMaterials((current) =>
      current.includes(material) ? current.filter((item) => item !== material) : [...current, material],
    );
  }

  function clearFilters() {
    setQuery("");
    if (!lockCategory) setCategory("all");
    setSelectedMaterials([]);
    setPriceRange("all");
    setSortOrder("featured");
    setAvailableOnly(false);
  }

  const catalogHref = useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== "all") params.set("categoria", category);
    if (selectedMaterials.length) params.set("material", selectedMaterials.map(materialCodeFromLabel).join(","));
    if (priceRange !== "all") params.set("precio", priceRange);
    if (sortOrder !== "featured") params.set("orden", sortOrder);
    if (availableOnly) params.set("disponibles", "1");
    return `/catalogo${params.size ? `?${params.toString()}` : ""}`;
  }, [availableOnly, category, priceRange, query, selectedMaterials, sortOrder]);

  const filters = (
    <div className="grid gap-7">
      {!lockCategory ? (
        <fieldset>
          <legend className="text-sm font-bold">Categoría</legend>
          <div className="mt-3 grid gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-panel px-2 hover:bg-muted">
              <input
                type="radio"
                name="category"
                value="all"
                checked={category === "all"}
                onChange={(event) => setCategory(event.target.value)}
                className="size-4 accent-dark"
              />
              Todas
            </label>
            {categories.map((item) => (
              <label
                key={item.slug}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-panel px-2 hover:bg-muted"
              >
                <input
                  type="radio"
                  name="category"
                  value={item.slug}
                  checked={category === item.slug}
                  onChange={(event) => setCategory(event.target.value)}
                  className="size-4 accent-dark"
                />
                {item.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="text-sm font-bold">Material</legend>
        <div className="mt-3 grid gap-2">
          {materials.map((material) => (
            <label
              key={material}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-panel px-2 hover:bg-muted"
            >
              <input
                type="checkbox"
                checked={selectedMaterials.includes(material)}
                onChange={() => toggleMaterial(material)}
                className="size-4 rounded accent-dark"
              />
              {material}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-2">
        <FieldLabel htmlFor="price-filter">Precio</FieldLabel>
        <select
          id="price-filter"
          value={priceRange}
          onChange={(event) => setPriceRange(event.target.value as PriceRange)}
          className="h-12 rounded-control border border-input bg-surface px-4 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20"
        >
          <option value="all">Todos los precios</option>
          <option value="under-3000">Menos de $ 3.000</option>
          <option value="3000-4000">$ 3.000 a $ 4.000</option>
          <option value="over-4000">Más de $ 4.000</option>
        </select>
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-panel px-2 hover:bg-muted">
        <input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} className="size-4 rounded accent-dark" />
        Sólo disponibles
      </label>

      <Button variant="ghost" onClick={clearFilters}>
        <X aria-hidden="true" /> Limpiar filtros
      </Button>
      <Button asChild><a href={catalogHref}>Aplicar filtros</a></Button>
    </div>
  );

  return (
    <div>
      <div className="grid gap-4 border-y border-border py-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-2">
          <FieldLabel htmlFor="catalog-search">Buscar productos</FieldLabel>
          <Input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre o descripción"
          />
        </div>
        <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-end gap-3 lg:w-auto">
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            aria-controls="mobile-filters"
          >
            <SlidersHorizontal aria-hidden="true" /> Filtros
          </Button>
          <div className="grid min-w-0 gap-2 lg:min-w-48">
            <FieldLabel htmlFor="sort-order">Ordenar</FieldLabel>
            <select
              id="sort-order"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              className="h-12 min-w-0 w-full rounded-control border border-input bg-surface px-4 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20"
            >
              <option value="featured">Destacados</option>
              <option value="newest">Nuevos ingresos</option>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
            </select>
          </div>
        </div>
      </div>

      {showFilters ? (
        <div id="mobile-filters" className="border-b border-border py-6 lg:hidden">
          {filters}
        </div>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filtros del catálogo">
          <div className="sticky top-28">{filters}</div>
        </aside>

        <div>
          <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">
            {filteredProducts.length} {filteredProducts.length === 1 ? "resultado" : "resultados"}
          </p>
          {filteredProducts.length > 0 ? (
            <ProductGrid products={filteredProducts} className="lg:grid-cols-3" />
          ) : (
            <EmptyState
              title="No encontramos resultados"
              description="Probá con otra búsqueda o limpiá los filtros para volver a ver las piezas."
              action={<Button onClick={clearFilters}>Limpiar filtros</Button>}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export { CatalogExperience };
