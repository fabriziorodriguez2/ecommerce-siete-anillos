# Interfaz pública — Siete Anillos

## Resultado

La interfaz pública conserva el Design System existente y ahora consulta el catálogo real en PostgreSQL. La creación comercial de órdenes continúa fuera de alcance y el carrito no reserva inventario.

### Rutas

| Ruta | Implementación |
|---|---|
| `/` | hero editorial, búsqueda, categorías, destacados, nuevos ingresos, colecciones demo, confianza y envíos |
| `/catalogo` | búsqueda, categoría, material, precio, ordenamiento, grilla y estado vacío |
| `/categorias/[slug]` | páginas estáticas para anillos, collares y pulseras con catálogo filtrado |
| `/productos/[slug]` | galería, precio UYU, material, descripción, disponibilidad, cantidad y carrito |
| `/carrito` | persistencia local, cantidades, validación servidor, solicitud idempotente y continuidad por WhatsApp |
| `/contacto` | Instagram confirmado y placeholders explícitos para datos comerciales pendientes |
| `/envios` | cobertura nacional confirmada y condiciones pendientes claramente rotuladas |

## Datos del catálogo

Productos y categorías se consultan mediante `src/modules/persistence/public-catalog.ts`; los DTO públicos usan los tipos de `src/modules/catalog/types.ts`. Los mocks permanecen sólo para pruebas y composiciones editoriales demostrativas.

- Todos los nombres comienzan con `Demo ·`.
- Todas las descripciones aclaran que no representan catálogo real.
- Los precios se guardan como strings de unidades menores (`priceMinor`) y se operan con `BigInt`; no se usan floats.
- Disponibilidad, destacados, nuevos ingresos y colecciones son únicamente estados para probar la UI.
- Los selectores de catálogo trabajan completamente en cliente sobre este dataset centralizado.

## Carrito y WhatsApp

El carrito vive en `localStorage` bajo una clave versionada y se expone mediante `CartProvider`/`useCart`. Admite cantidades de 1 a 99, eliminación, vaciado y subtotal exacto.

Los CTA de WhatsApp usan un share intent sin número comercial configurado. El mensaje comienza con `DEMO — Esta consulta no es un pedido real.` No se persiste ninguna solicitud, no se descuenta stock y no se afirma que el mensaje fue enviado.

## Componentes incorporados

- `CatalogExperience`: búsqueda, filtros responsive, ordenamiento y vacío.
- `ProductGrid` y `ProductCard`: grilla reutilizable con imagen optimizada, badges Demo/stock y precios.
- `ProductGallery`: imagen principal y miniaturas seleccionables.
- `QuantitySelector`: control accesible con mínimos/máximos.
- `ProductPurchasePanel`: cantidad y agregado al carrito.
- `CartPageContent`: líneas, subtotal, persistencia y CTA.
- `ProductSearch`: búsqueda desde home hacia catálogo.
- `StoreHeader`, `DemoNotice` y `StoreFooter`: infraestructura de navegación pública.
- `loading.tsx`: estado de carga de rutas con skeletons estables.

## Activos visuales generados

Se usó la herramienta integrada de Image Generation en modo built-in (`product-mockup`). Los archivos finales se copiaron a `public/images/demo/`:

- `hero-jewelry.png`: sin uso desde 2026-12. Su anillo ancho satinado se leía como acero, y la marca trabaja sólo oro y plata. El hero usa `necklace-organic.png`.
- `ring-smoky-stone.png`: anillo ficticio de plata con piedra color humo.
- `necklace-organic.png`: collar ficticio de plata y detalle champagne.
- `bracelet-links.png`: pulsera ficticia de eslabones orgánicos.

Prompts finales: fotografía de producto premium y fotorrealista, fondos marfil/piedra/lino, iluminación suave, plata y champagne; siempre sin texto, logos, marcas, manos, cajas, precios ni marcas de agua, y con la restricción de que las piezas fueran demostrativas y no imitaran productos reales identificables.

Las capturas de Instagram continúan siendo sólo referencia visual y no se publican como activos. Desde 2026-12 el logo raster aprobado se usa como favicon, imagen de Open Graph y en el footer oscuro (`public/images/brand/`). El header conserva el wordmark tipográfico.

## Pruebas y verificación

- `QuantitySelector`: incremento, decremento y límite mínimo.
- `CatalogExperience`: búsqueda, reducción de resultados y estado vacío.
- `CartProvider`: selección de cantidad y agregado al carrito.
- Revisión renderizada de home desktop/mobile, catálogo desktop, producto mobile y carrito desktop.
- Lint, TypeScript, Vitest y build deben permanecer como quality gates.

## Pendientes

### Negocio y contenido

- catálogo, SKU, precios, materiales y disponibilidad reales;
- número oficial de WhatsApp y texto aprobado;
- costos, plazos, modalidades y políticas de envío;
- datos de contacto/dirección que la marca decida publicar;
- logo vectorial o PNG transparente autorizado;
- fotografías reales con derechos confirmados y textos alternativos revisados.

### Técnica

- reemplazar mocks por casos de uso/repositorios Prisma;
- validación de carrito en servidor antes de crear una solicitud;
- creación real de `AWAITING_CONTACT` e idempotencia de inventario según arquitectura;
- Cloudinary y transformaciones de producción;
- sincronizar filtros con URL completa, paginación y cache tags;
- pruebas E2E de navegación y accesibilidad automatizada;
- definir analítica/observabilidad únicamente si producto la aprueba.

