# Dirección de diseño — Siete Anillos

## 1. Fuentes analizadas

- `siete-anillos/references/shop-style-reference.md`
- `instagram-perfil.jpeg`
- `instagram-productos-1.jpeg`
- `instagram-productos-2.jpeg`
- `logo.jpeg`

La referencia Shop aporta un modelo de exploración liviano: fotografía dominante, superficies claras, tarjetas suaves, controles tipo píldora y mucho espacio. Instagram muestra una marca artesanal con piezas variadas de plata, oro y piedras, fotografía de fondos cálidos/neutros y una identidad negro-dorado. El logo disponible es raster cuadrado, negro, con anillo/diamante, trazo circular champagne y el lema “en cada detalle”.

## 2. Concepto

**Boutique cálida, producto protagonista.** La experiencia debe sentirse contemporánea y accesible, no como una joyería fría ni como una copia de Shop. La interfaz queda deliberadamente neutra para que el color de piedras y metales sea la variedad visual.

Se adopta de Shop:

- jerarquía basada en fotografía;
- tarjetas redondeadas y sombras muy suaves;
- búsqueda y filtros compactos tipo píldora;
- ritmo amplio entre secciones;
- contenido de ancho limitado y navegación simple.

Se adapta o descarta:

- el violeta se reemplaza por dorado champagne/negro;
- no se usa barra lateral fija: header horizontal en escritorio y navegación compacta en móvil;
- no se replica la constelación compleja de tarjetas si perjudica legibilidad o rendimiento;
- el dorado no se usa como texto pequeño sobre blanco por contraste;
- administración utiliza una estética más sobria y densa que la tienda.

## 3. Tokens iniciales

Los valores son dirección de diseño y deben validarse en prototipo accesible.

### Color

| Token semántico | Valor inicial | Uso |
|---|---:|---|
| `background` | `#FAF7F0` | marfil de página |
| `surface` | `#FFFFFF` | tarjetas y formularios |
| `foreground` | `#171615` | texto principal y CTA primario |
| `muted` | `#F1ECE2` | bandas y estados sutiles |
| `muted-foreground` | `#6C675F` | texto secundario |
| `border` | `#E7DFD1` | separadores y campos |
| `champagne` | `#B68A45` | acento de marca, íconos grandes y detalles |
| `champagne-soft` | `#E7D5B4` | fondos decorativos y foco complementario |
| `destructive` | `#B42318` | errores y acciones destructivas |
| `success` | `#237A57` | confirmación y disponibilidad |

El CTA principal es negro con texto marfil. Champagne se reserva para acentos y no comunica por sí solo un estado. Todos los pares deben alcanzar WCAG AA.

**Ajuste 2026-12 — colores del logo.** El dorado y el negro se toman del logo oficial: `champagne` `#B68C50` (dorado medio), `ring` `#96682D` (dorado profundo, foco visible con contraste ≥ 3:1 sobre marfil) y `dark` `#1F1F1F` (negro del fondo del logo). Reemplazan a los valores anteriores en los mismos lugares —subrayados, encabezados del footer, CTA, barra superior y footer— sin sumar usos: no se agregan fondos dorados, degradados ni texto dorado pequeño sobre claro. Champagne sobre `dark` mide ~5,4:1.

### Tipografía

- **Display:** Cormorant Garamond, peso 500–600, para H1/H2 y momentos de marca.
- **UI y cuerpo:** Manrope, peso 400–600, para lectura, precios, controles y panel.
- Fallbacks definidos con `next/font`; no depender de tipografías comerciales no licenciadas.
- Escala fluida: display 40–64 px, H1 interior 32–48 px, H2 26–36 px, cuerpo 16–18 px, metadata mínimo 14 px.
- Precios y números con cifras tabulares en administración.

### Forma, espacio y elevación

- escala base de 4 px; espacios frecuentes 8, 12, 16, 24, 32, 48, 64 y 80;
- radios contenidos: controles e imágenes 2 px, tarjetas y paneles 4 px (decisión 2026-12: se descartan píldoras y radios amplios para una estética más precisa de joyería);
- sin sombras ni blur decorativos en la tienda; la jerarquía se construye con tipografía, espacio y bordes finos;
- iconos sólo con función (buscar, carrito, menú, cerrar, eliminar, cantidad); no se usan como adorno ni dentro de círculos de color;
- ancho público máximo 1200–1280 px y padding móvil 16 px;
- targets táctiles de al menos 44×44 px.

## 4. Fotografía y logo

Las capturas muestran anillos, cadenas, pulseras, colgantes y piezas con piedras sobre blanco, madera, tela y utilería artesanal. Hay variación de temperatura, recorte y resolución. Para lograr coherencia:

- portada de producto en relación 1:1, galería permitiendo el original sin deformación;
- fondo preferentemente marfil, blanco o piedra cálida; luz suave y metal fiel;
- evitar filtros que cambien el color de plata, oro o piedras;
- carga con recorte/foco controlado en Cloudinary y `alt` descriptivo obligatorio;
- no mezclar texto incrustado en imágenes de producto;
- reservar lifestyle para hero/destacados; catálogo prioriza lectura clara de la pieza;
- la tienda trabaja sólo oro y plata: no usar imágenes de piezas que se lean como acero o titanio (bandas anchas satinadas en gris frío) ni mencionar esos metales.

`logo.jpeg` sirve como referencia, no como activo final óptimo: tiene fondo negro integrado, formato raster y espacio circular amplio. Antes del lanzamiento se necesita versión vectorial o PNG transparente autorizada, variantes horizontal/isotipo y reglas de área de protección. No se debe vectorizar automáticamente y asumir fidelidad sin aprobación de la marca.

**Uso actual del logo (2026-12):** favicon (`src/app/icon.png`, `src/app/apple-icon.png`), imagen de Open Graph (`public/images/brand/siete-anillos-og.jpg`) y footer, cuyo fondo `dark` coincide con el negro del logo. En el header claro se mantiene el wordmark tipográfico, porque el logo trae el fondo negro integrado. La versión vectorial o transparente sigue pendiente.

## 5. Layout público

### Header

Header horizontal, marca a la izquierda, catálogo/categorías/envíos al centro y búsqueda/carrito a la derecha. En móvil: logo, búsqueda accesible y carrito; menú en sheet. Puede fijarse al desplazar si no oculta contenido ni foco.

### Home

1. hero editorial con mensaje breve, CTA “Ver joyas” y fotografía real;
2. categorías como píldoras o tarjetas fotográficas;
3. productos destacados en grilla/rail accesible;
4. bloque de valor: plata 925/950, oro, combinaciones y envíos a Uruguay, sólo con textos confirmados;
5. continuidad por WhatsApp explicada sin prometer compra automática;
6. footer con contacto y navegación.

### Catálogo y producto

- Materiales (decisión 2026-12): Plata 925, Plata 950, Oro, Plata y oro y Piedras. La marca trabaja sólo oro y plata; "Piedras" agrupa piezas con piedras.

- Grilla: 2 columnas móvil, 3 tablet, 4 escritorio cuando el ancho lo permita.
- Filtros en línea/escritorio y sheet/móvil; selección visible y removible.
- Tarjeta sin información superpuesta a la pieza: imagen, nombre, precio y disponibilidad debajo.
- Detalle: galería a la izquierda y panel de compra a la derecha en escritorio; apilado en móvil.
- CTA exacto: “Agregar al carrito”; en carrito: “Continuar en WhatsApp”. Nunca “Comprar ahora” o “Pedido confirmado” antes de la validación administrativa.

### Carrito y transición

La vista resume ítems, cantidades y total estimado. Antes de abrir WhatsApp presenta el texto: “Vas a continuar la consulta por WhatsApp. Esto no confirma el envío del mensaje ni reserva las piezas.” Tras crear la solicitud, el enlace se abre por acción explícita y se conserva el número de referencia.

## 6. Panel administrativo

El admin comparte tipografía y tokens, pero prioriza claridad:

- sidebar en escritorio y navegación compacta móvil;
- fondo marfil muy tenue, superficies blancas y tablas con separadores;
- estados combinan texto, icono y color;
- confirmación de orden muestra ítems, cantidades, stock actual y consecuencia exacta;
- acciones destructivas separadas y con confirmación;
- formularios largos por secciones, errores en campo y resumen superior;
- no usar tarjetas decorativas cuando una tabla comunica mejor.

Etiquetas visibles de estados:

| Estado técnico | Etiqueta | Tono |
|---|---|---|
| `AWAITING_CONTACT` | Contacto no verificado | neutro/ámbar accesible |
| `CONFIRMED` | Confirmada | verde |
| `COMPLETED` | Completada | negro/neutro |
| `CANCELLED` | Cancelada | rojo/gris |

## 7. Estados y accesibilidad

Cada página/componente debe diseñar: carga, vacío, error, éxito, deshabilitado y contenido largo. Además:

- foco visible de 2 px y orden lógico;
- etiquetas persistentes, no sólo placeholders;
- mensajes de error asociados con `aria-describedby`;
- diálogos con foco atrapado y retorno correcto;
- carruseles operables sin arrastre y sin autoplay;
- iconos con texto o nombre accesible;
- skeletons que no generen salto de layout;
- `prefers-reduced-motion`; transiciones 150–250 ms sin animaciones ornamentales obligatorias;
- imágenes con `alt` útil o vacío si son puramente decorativas.

## 8. Componentes y criterios visuales de aceptación

- Los tokens semánticos se centralizan; no se dispersan hexadecimales por componentes.
- shadcn/ui se tematiza, no se usa con su apariencia por defecto sin revisión.
- Home, catálogo, detalle y carrito mantienen identidad coherente en 320, 768, 1024 y 1440 px.
- No hay texto champagne pequeño sobre marfil/blanco ni información indicada sólo por color.
- Fotografías no se deforman y mantienen foco razonable en recortes responsive.
- Logo legible y con variante adecuada para fondo claro/oscuro.
- Controles tienen estados hover, focus, active, disabled y error.
- Administración diferencia inequívocamente solicitud de venta confirmada.
- El flujo completo funciona por teclado y respeta reducción de movimiento.

