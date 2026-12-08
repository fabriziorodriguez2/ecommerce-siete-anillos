# Entrega de rediseño integral

## Alcance ejecutado

- Home inmersiva con narrativa editorial, categorías, selección real del catálogo, bloque de campaña, confianza y cierre comercial.
- Sistema visual consolidado en `docs/design-system.md` y `src/app/globals.css`.
- Header, footer, catálogo, categorías, producto y carrito alineados con la nueva jerarquía.
- Galería ampliable y estados de carga, vacío, sin stock, error y disabled preservados.
- Tres momentos de motion específicos, sin dependencia nueva y con `prefers-reduced-motion`.
- Flujo de carrito → solicitud → WhatsApp intacto; no reserva ni descuenta stock.
- Biblioteca de once piezas publicitarias fuera de `public/`.

## Activos de campaña

La herramienta integrada de Image Generation se usó en modo built-in `product-mockup`, con fotografías reales entregadas como fuente de verdad. Los prompts finales bloquearon geometría, proporción, colores, piedras y acabados, y prohibieron texto, logos, joyas adicionales y cambios de producto.

| Archivo web | Fuente | Uso |
|---|---|---|
| `public/images/campaign/hero-bands.webp` | dos anillos anchos con bordes dorados | hero y campañas horizontales |
| `public/images/campaign/editorial-spirals.webp` | anillos circulares violeta, azul y naranja | bloque editorial y redes |
| `public/images/campaign/pendants-banner.webp` | cinco dijes de cruz con vidrio de color | banner de colección y redes |

Los PNG maestros se conservan en `assets/marketing/source/`. Son fotografías de campaña y no deben usarse como prueba de detalle en fichas de producto.

## Biblioteca publicitaria

`npm run assets:marketing` regenera de manera determinista:

- 3 cuadrados `1080×1080`;
- 3 verticales de feed `1080×1350`;
- 3 historias `1080×1920`;
- 2 banners `1920×720`.

Los resultados viven en `assets/marketing/exports/` y no se publican automáticamente.

## Registro de iteraciones

### Línea base

Se capturó el estado original en 390, 768, 1440 y 1920 px bajo `artifacts/visual-audit/before/`. Se detectaron hero poco inmersivo, exceso de vacío en desktop, placeholders con demasiado peso visual, ausencia de motion propio y una jerarquía pública todavía genérica.

### Iteración 1

Se incorporaron las placas de campaña, la nueva home, header/footer refinados, tarjetas editoriales y los tres momentos de motion. Capturas: `artifacts/visual-audit/iteration-1/`.

Evaluación: identidad 8.8, dirección artística 8.9, imágenes 9.1, motion 8.3, mobile 8.2, conversión 8.6, consistencia 8.5, rendimiento 8.8, accesibilidad 8.6.

Hallazgos: contraste insuficiente del banner de dijes en 390 px; catálogo/producto aún demasiado cercanos a tarjetas genéricas; carrito visualmente separado del nuevo sistema.

### Iteración 2

Se reforzó el velo móvil del banner, se redujo su ancho de copy, se cambió la proporción de producto a 4:5, se eliminaron radios decorativos innecesarios, se añadió ampliación real de fotografías y se alinearon encabezados de catálogo/categoría/carrito.

Evaluación: identidad 9.2, dirección artística 9.2, imágenes 9.3, motion 8.8, mobile 9.0, conversión 9.0, consistencia 9.0, rendimiento 8.9, accesibilidad 8.9.

### Iteración 3

Se corrigió la reducción de movimiento para eliminar por completo las animaciones decorativas, se validó el flujo administrativo real y se consolidó la composición final en producción. Capturas en 390, 768, 1440 y 1920 px: `artifacts/visual-audit/iteration-3/`.

Evaluación final: identidad 9.3, dirección artística 9.3, imágenes 9.3, motion 9.1, mobile 9.2, conversión 9.1, consistencia 9.2, rendimiento 9.0, accesibilidad 9.1.

El auditor final no registró errores de consola ni animaciones activas bajo `prefers-reduced-motion: reduce`. Axe no encontró violaciones WCAG críticas en el catálogo móvil. El E2E cubrió autenticación administrativa, catálogo, carrito, solicitud, enlace de WhatsApp, confirmación/cancelación de orden y descuento/reposición de inventario.

## Validaciones

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- `npm run test:e2e`
- `npm run assets:marketing`

La suite de integración con PostgreSQL queda condicionada a una `TEST_DATABASE_URL` aislada; no se apuntó a la base local de desarrollo para afirmar garantías transaccionales.

## Limitaciones de contenido

- No se recibió logo vectorial o PNG transparente autorizado; permanece un wordmark tipográfico temporal.
- Los productos persistidos de desarrollo no tienen imágenes Cloudinary, por lo que muestran un placeholder honesto en lugar de asociarles fotos sin evidencia.
- `public/images/demo/*` contiene imágenes ficticias heredadas; sólo se usan en el catálogo mock y permanecen rotuladas como `Demo`.
- El WhatsApp aprobado es `097 774 665` (`59897774665` para `wa.me`). Costos/plazos de envío y otros datos comerciales siguen pendientes de aprobación.
- No se publicaron piezas ni se ejecutó deploy o push.
