# Design System — Siete Anillos

## Alcance

Esta primera versión implementa exclusivamente infraestructura visual y un showroom técnico en `/`. No contiene catálogo real, backend, autenticación, carrito funcional ni integración con WhatsApp. El contenido de muestra está marcado como temporal.

## Fundamentos

- **Lienzo:** `#F7F4EF`.
- **Superficie:** `#FFFFFF`.
- **Texto:** `#171717`.
- **Texto secundario:** `#6E6A64`.
- **Borde:** `#E7E1D8`.
- **Champagne:** `#C9A86A`, usado como detalle; no como texto pequeño sobre fondos claros.
- **Oscuro:** `#2B2622`, usado en CTA y superficies de alto contraste.
- **Display:** Cormorant Garamond 500/600 mediante `next/font`.
- **Interfaz:** Manrope mediante `next/font`.
- **Espaciado:** base de 4 px, con ritmo principal 8/12/16/24/32/48/64/96.
- **Forma:** controles pill, tarjetas de 24 px e imágenes internas de 18 px.
- **Elevación:** tres sombras cálidas y difusas (`soft`, `card`, `lifted`).
- **Layout:** contenedor máximo de 1280 px, gutter fluido y secciones de 64–96 px.

Los tokens viven en `src/app/globals.css` y se exponen a Tailwind mediante `@theme inline`. Los componentes consumen nombres semánticos; no contienen colores hexadecimales propios.

## Componentes

| Componente | Archivo | Uso |
|---|---|---|
| `Button` | `src/components/ui/button.tsx` | variantes principal, champagne, outline, ghost y destructive; tamaños normal, pequeño, grande e icono |
| `Input` | `src/components/ui/input.tsx` | campo pill con hover, focus, error y disabled |
| `Field*` | `src/components/ui/field.tsx` | label, descripción y error accesible |
| `Skeleton` | `src/components/ui/skeleton.tsx` | bloque de carga reducido con `prefers-reduced-motion` global |
| `Container` / `Section` | `src/components/layout/container.tsx` | ancho, gutters y ritmo vertical consistentes |
| `SectionHeading` | `src/components/layout/section-heading.tsx` | encabezado editorial reutilizable |
| `Wordmark` | `src/components/brand/wordmark.tsx` | marca tipográfica temporal hasta recibir el original aprobado |
| `SiteHeader` | `src/components/navigation/site-header.tsx` | navegación horizontal y disclosure móvil sin estado global |
| `Breadcrumbs` | `src/components/navigation/breadcrumbs.tsx` | contexto de navegación con `aria-current` |
| `CategoryChip` | `src/components/catalog/category-chip.tsx` | filtro pill con estado seleccionado y `aria-pressed` |
| `ProductCard` | `src/components/catalog/product-card.tsx` | tarjeta image-first con `next/image`, fallback y disponibilidad |
| `ProductGridSkeleton` | `src/components/feedback/product-grid-skeleton.tsx` | carga responsive conservando la geometría de la grilla |
| `EmptyState` | `src/components/feedback/empty-state.tsx` | estado vacío con icono y acción opcional |

## Decisiones visuales

- Se conserva de Shop la ligereza, la fotografía protagonista, el aire y los controles suaves.
- Se descartan el violeta y la barra lateral pública; la identidad usa negro cálido y champagne.
- Las tarjetas no superponen el nombre o precio sobre la pieza.
- El dorado sólo acentúa: el CTA principal es oscuro para asegurar jerarquía y contraste.
- El panel administrativo podrá reutilizar tokens, reduciendo radios y densidad según `docs/design-direction.md`.
- `logo.jpeg` no se publica como logo final. El wordmark actual es temporal y accesible.
- Las capturas de Instagram son referencia de dirección fotográfica, no activos de producción.

## Accesibilidad y responsive

- targets interactivos mínimos de 44 px;
- foco visible global y específico en campos;
- labels persistentes, errores con `role="alert"` y ejemplo de `aria-describedby`;
- chips con `aria-pressed`, breadcrumbs con nombre y página actual;
- navegación móvil basada en disclosure semántico;
- skeletons con `aria-busy` y placeholders sin contenido leído innecesariamente;
- reducción global de movimiento cuando el sistema la solicita;
- grillas 2/3/4 columnas y navegación adaptada desde 320 px.

## Incorporación futura

Al agregar páginas reales, se deben componer estas primitivas dentro de los módulos previstos en arquitectura. Las imágenes de producto vendrán de Cloudinary con dimensiones, transformación y `alt` reales. Antes del lanzamiento se necesita un logo vectorial o transparente aprobado y validación de contraste/lectura con contenido definitivo.
