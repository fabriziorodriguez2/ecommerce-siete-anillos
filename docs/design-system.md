# Design System — Siete Anillos

## Concepto

La interfaz pública adopta la dirección **boutique contemporánea cálida**: fotografía protagonista, contraste marfil/negro, acentos champagne y una jerarquía tipográfica sans serif limpia. El panel administrativo conserva los mismos tokens, pero mantiene densidad y radios más sobrios.

La marca no tiene una tipografía oficial verificable en los materiales entregados. El sistema usa Manrope para títulos, interfaz y lectura, con diferencias de escala y peso en lugar de una serif editorial. Se carga con `next/font` y no se presenta como tipografía oficial de la marca.

## Tokens

Los tokens viven en `src/app/globals.css` y se exponen a Tailwind mediante `@theme inline`.

| Rol | Valor | Uso |
|---|---:|---|
| `background` | `#FBF8F2` | lienzo marfil |
| `surface` | `#FFFEFB` | formularios y superficies de lectura |
| `foreground` | `#1F1B17` | texto principal |
| `muted` | `#F3EDE2` | fondos secundarios y piezas sin foto |
| `muted-foreground` | `#6A6158` | texto secundario |
| `border` / `input` | `#E5DCCD` / `#CFC3B1` | divisores / controles |
| `champagne` | `#B99A62` | líneas y dibujos; no se usa para texto sobre marfil |
| `ring` | `#7A5B2B` | foco y acentos de texto con contraste AA |
| `dark` | `#1F1B17` | pie y acción principal |
| `success` / `destructive` | `#2C6A4D` / `#A3281C` | estados |

- Títulos de la tienda: Newsreader (`text-title`). Interfaz, precios, logo y panel: Manrope.
- Contenedor público: 1440 px máximo, con gutter fluido de 16–72 px.
- Sección: 72–136 px según viewport.
- Target táctil mínimo: 44×44 px.
- Controles: esquinas de 2 px y sin sombra. Círculos sólo para talles y colores.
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

Transiciones de 200–500 ms en color, opacidad y paneles; sin revelados al desplazar. Con `prefers-reduced-motion` se anulan.

## Componentes públicos

| Componente | Función |
|---|---|
| `ProductDetail` | configuración, precio en vivo, acción principal y barra fija móvil |
| `OptionSelector` | talles, largos, colores y características propias; radios nativos |
| `ProductGallery` | deslizamiento, miniaturas y ampliación |
| `CatalogExperience` | filtros en URL, orden y estados vacíos |
| `Sheet` | modal en escritorio y panel inferior en móvil |
| `SizeGuide`, `SizeCalculator`, `LengthGuide` | guías ilustradas |
| `JewelryArt` | dibujo discreto para piezas sin fotografía |

## Accesibilidad

- foco visible global de 2 px;
- landmarks y headings ordenados;
- labels persistentes y errores asociados;
- controles con estados hover, active, disabled y `aria-*`;
- navegación operable por teclado;
- diálogos con `dialog`, cierre por botón, fondo o Escape y foco devuelto;
- contraste AA en pares de texto;
- motion reducido a duración mínima cuando el sistema lo solicita.
