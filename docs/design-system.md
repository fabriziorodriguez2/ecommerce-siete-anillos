# Design System — Siete Anillos

## Concepto

La interfaz pública adopta la dirección **boutique contemporánea cálida**: fotografía protagonista, contraste marfil/negro, acentos champagne y una jerarquía tipográfica sans serif limpia. El panel administrativo conserva los mismos tokens, pero mantiene densidad y radios más sobrios.

La marca no tiene una tipografía oficial verificable en los materiales entregados. El sistema usa Manrope para títulos, interfaz y lectura, con diferencias de escala y peso en lugar de una serif editorial. Se carga con `next/font` y no se presenta como tipografía oficial de la marca.

## Tokens

Los tokens viven en `src/app/globals.css` y se exponen a Tailwind mediante `@theme inline`.

| Rol | Valor | Uso |
|---|---:|---|
| `background` | `#F6F1E8` | lienzo marfil |
| `surface` | `#FFFFFF` | formularios y superficies de lectura |
| `foreground` | `#171513` | texto principal |
| `muted` | `#EBE4D9` | fondos secundarios y placeholders |
| `muted-foreground` | `#68615A` | texto secundario |
| `border` | `#DDD3C5` | divisores y contornos |
| `champagne` | `#B58A49` | acento, iconos y detalles grandes |
| `champagne-soft` | `#EAD9B8` | CTA secundario y fondos de acento |
| `dark` | `#201C18` | hero, footer y CTA principal |
| `success` | `#237A57` | disponibilidad confirmada |
| `destructive` | `#B42318` | errores y acciones destructivas |

- Display e interfaz: Manrope 500–700.
- UI: Manrope 400–700.
- Contenedor público: 1440 px máximo, con gutter fluido de 16–72 px.
- Sección: 72–136 px según viewport.
- Target táctil mínimo: 44×44 px.
- Controles: pill cuando la forma comunica una acción compacta.
- Medios editoriales y tarjetas de producto: bordes rectos o radio contenido; no se redondea cada superficie.

## Jerarquía y composición

- Los H1 editoriales usan tracking negativo y tamaños fluidos; el cuerpo nunca baja de 14 px.
- `editorial-kicker` combina una regla corta con texto uppercase sólo en momentos de orientación.
- Las tarjetas de catálogo mantienen nombre, precio y disponibilidad fuera de la imagen.
- Los precios usan cifras tabulares y siempre provienen del servidor.
- Las secciones oscuras se reservan para cambio de ritmo, no como tarjetas decorativas repetidas.
- El wordmark tipográfico sigue siendo temporal hasta recibir un logo vectorial o transparente autorizado.

## Fotografía

Los activos se separan por intención:

- `public/images/campaign/`: fotografías de campaña optimizadas para la web. Pueden ambientar, pero no sustituyen la evidencia visual de una ficha.
- Cloudinary / `ProductImage`: fotografías auténticas de catálogo, con dimensiones y `alt` persistidos.
- `assets/marketing/source/`: placas maestras de campaña en PNG.
- `assets/marketing/exports/`: piezas publicitarias fuera de los assets públicos de producción.
- `public/images/demo/`: piezas ficticias heredadas, permitidas únicamente cuando están marcadas como `Demo`.

Las placas de campaña generadas se basan en fotos reales entregadas y bloquean geometría, color, piedra y acabado. Si una futura generación cambia el producto, debe descartarse.

## Motion

El sitio implementa una secuencia de motion propia sin dependencia adicional:

1. entrada cinematográfica del hero con profundidad, barrido metálico y copy escalonado;
2. revelados por scroll con blur, escala y ritmo progresivo en secciones y productos;
3. desplazamiento fotográfico lento en el banner de dijes;
4. brillo direccional y elevación física al explorar tarjetas, categorías y CTA.

Todos se desactivan mediante `prefers-reduced-motion`. Ninguno bloquea scroll, autoplay o interacción táctil.

## Componentes públicos

| Componente | Responsabilidad |
|---|---|
| `SiteHeader` | navegación sticky, búsqueda, carrito y disclosure móvil |
| `ProductCard` / `ProductGrid` | lectura image-first responsive 2/3/4 columnas |
| `CatalogExperience` | búsqueda, filtros, orden, URL compartible y estados vacíos |
| `ProductGallery` | selección de imagen y ampliación modal nativa |
| `ProductPurchasePanel` | cantidad, agregado y estado sin stock |
| `CartPageContent` | carrito local, validación, datos mínimos y continuación por WhatsApp |
| `EmptyState` / `ProductGridSkeleton` | vacíos y carga sin layout shift relevante |

## Accesibilidad

- foco visible global de 2 px;
- landmarks y headings ordenados;
- labels persistentes y errores asociados;
- controles con estados hover, active, disabled y `aria-*`;
- navegación operable por teclado;
- ampliación de producto con `dialog`, cierre por botón, fondo o Escape;
- contraste AA en pares de texto;
- motion reducido a duración mínima cuando el sistema lo solicita.
