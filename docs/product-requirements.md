# Requisitos de producto — MVP Siete Anillos

## 1. Visión

Crear una tienda de joyería profesional para Siete Anillos, Montevideo, con catálogo público y panel propio para productos, categorías, inventario y pedidos. La conversión se continúa en WhatsApp; el MVP no cobra ni verifica mensajes automáticamente.

## 2. Usuarios y objetivos

- **Comprador:** descubrir piezas, conocer precio y disponibilidad, armar un carrito y llevar una consulta clara a WhatsApp sin registrarse.
- **Administrador:** mantener el catálogo y las imágenes, conocer stock real, revisar solicitudes, confirmar órdenes recibidas y configurar el WhatsApp de destino.

## 3. Alcance exacto del MVP

### Incluido

- inicio responsive con propuesta de marca, categorías y productos destacados;
- catálogo paginado con búsqueda textual, filtro por categoría y disponibilidad;
- detalle con imágenes, descripción, categoría, precio UYU y estado de stock;
- carrito local con cantidades y total estimado;
- creación segura de una solicitud y apertura de WhatsApp con resumen e identificador;
- información de contacto y envíos a todo Uruguay;
- login exclusivo para administradores;
- gestión privada de cuentas administradoras, activación y restablecimiento seguro de contraseña;
- dashboard con conteos operativos básicos;
- alta, edición, publicación/despublicación y consulta de productos;
- categorías: alta, edición, activación/desactivación y orden;
- carga, orden y eliminación de fotos mediante Cloudinary;
- edición de precio y ajustes auditados de stock;
- listado/detalle de solicitudes y órdenes, filtros por estado y transiciones válidas;
- configuración de número y texto base de WhatsApp;
- variantes de producto (talle, largo, color de piedra y características propias) con precio, SKU, stock, fotos y disponibilidad por combinación;
- colecciones, precio anterior, barra de anuncios y guía de talles configurables desde el panel.

### Excluido

- pagos online, facturación y conciliación;
- cuentas, login, historial o favoritos de compradores;
- envío automático, bot, webhook o comprobación de entrega de WhatsApp;
- reservas de stock al agregar al carrito o abrir WhatsApp;
- cálculo automatizado de costo de envío, tracking o integración logística;
- cupones, promociones, reseñas, puntos, newsletters o marketplace;
- multiidioma, multimoneda, múltiples depósitos o roles administrativos diferenciados;
- importación masiva y analítica avanzada.

Esas exclusiones no deben aparecer como controles inactivos ni tablas “por si acaso”.

## 4. Requisitos funcionales

### RF-01 — Descubrimiento

- La home presenta identidad Siete Anillos, acceso al catálogo, categorías activas, productos destacados y la información esencial de envíos/contacto.
- La navegación funciona con teclado, lector de pantalla y pantallas desde 320 px.

### RF-02 — Catálogo

- Sólo se muestran productos publicados de categorías activas.
- Se puede buscar por nombre/descripción y filtrar por categoría y disponibilidad.
- Filtros y página se reflejan en la URL para poder compartir y volver atrás.
- Cada resultado muestra foto principal, nombre, precio UYU y disponibilidad.

### RF-03 — Producto

- La página muestra galería ordenada, descripción, categoría, precio y stock cualitativo.
- Un producto agotado no puede agregarse al carrito.
- No se publica la cantidad exacta salvo decisión posterior del negocio.

### RF-03b — Variantes

- Un producto puede ser simple o tener variantes; los simples no cambian.
- Sólo existen las combinaciones que la administración crea. Una combinación inexistente no se puede comprar.
- El precio es "Desde $X" si las variantes difieren y exacto al completar la selección.
- "A consultar" abre WhatsApp y nunca entra al carrito ni a un pedido.
- La guía de talles explica cómo medir. La tabla y la calculadora aparecen sólo cuando la joyería indica su sistema y publica sus equivalencias.

### RF-04 — Carrito

- Se agregan, eliminan y actualizan cantidades sin cuenta.
- El carrito persiste en ese navegador y tolera productos luego despublicados o sin stock, informando el problema.
- El total es informativo y se recalcula con datos del servidor antes de continuar.

### RF-05 — Continuación por WhatsApp

- Al continuar, el servidor valida existencia, publicación, precio y disponibilidad.
- El comprador informa nombre, teléfono y dirección de entrega, sin crear una cuenta.
- Se crea una solicitud `AWAITING_CONTACT` con snapshots y número público; no se descuenta stock.
- El mensaje contiene el identificador, datos de contacto y entrega, ítems, cantidades y total estimado, y se abre al `59897774665` configurado.
- La pantalla usa lenguaje inequívoco: abrir WhatsApp no confirma envío ni compra.
- No se marca contacto recibido ni venta por el hecho de abrir el enlace.

### RF-06 — Administración y catálogo

- Sólo una sesión de administrador válida accede al panel o ejecuta mutaciones.
- Productos: nombre, slug, descripción, categoría, precio, stock, destacado, estado e imágenes.
- El identificador técnico de compatibilidad se genera en servidor y no forma parte de la experiencia. El slug es único. Precio no puede ser negativo. Stock nunca puede quedar negativo.
- Despublicar conserva historial de órdenes; eliminar físicamente un producto referenciado no está permitido.

### RF-07 — Inventario

- Todo cambio genera un movimiento con delta, saldo resultante, motivo, fecha y actor/origen.
- Un ajuste manual requiere motivo.
- Confirmar una orden descuenta todos sus ítems o ninguno.
- Repetir la confirmación no produce un segundo descuento.
- Cancelar una orden confirmada repone todos sus ítems una sola vez; cancelar una solicitud no afecta stock.

### RF-08 — Pedidos

- Estados: `AWAITING_CONTACT`, `CONFIRMED`, `COMPLETED`, `CANCELLED`.
- El admin puede filtrar y abrir el detalle con snapshot de ítems y trazabilidad de estados.
- Sólo se permiten las transiciones definidas en arquitectura.
- Confirmar requiere stock suficiente y confirmación explícita en UI.
- Una solicitud nunca se contabiliza visualmente como venta confirmada.

### RF-09 — Configuración

- El administrador edita el número de WhatsApp internacional y el texto introductorio.
- El número se valida y normaliza sin `+`, espacios ni signos para `wa.me`.
- Debe existir una única configuración activa; si falta o es inválida, se bloquea la continuación con un error operable.

## 5. Requisitos no funcionales

- **Seguridad:** OWASP básico, Auth.js, Argon2id, cookies seguras, throttling de login, autorización en servidor, carga Cloudinary firmada y secretos fuera del repositorio.
- **Consistencia:** dinero exacto, constraints en DB, operaciones de inventario serializables e idempotentes.
- **Rendimiento:** objetivo p75 móvil en producción de LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1 en páginas públicas principales, sujeto a calidad de imágenes y red real.
- **Accesibilidad:** objetivo WCAG 2.2 AA en flujos principales; contraste, foco visible, labels, errores asociados y alternativas de texto.
- **SEO:** metadata, canonical, sitemap y datos de producto básicos; páginas admin excluidas de indexación.
- **Compatibilidad:** últimas dos versiones estables de Chrome, Safari, Firefox y Edge; iOS/Android actuales razonables.
- **Observabilidad:** logs estructurados de errores y mutaciones críticas, sin contraseñas, tokens ni contenido completo del mensaje.
- **Recuperación:** backup de base y procedimiento probado de restauración antes del lanzamiento.

## 6. Criterios de aceptación del MVP

1. Un visitante puede encontrar una pieza, agregarla, revisar cantidades y abrir WhatsApp con un mensaje correcto sin crear cuenta.
2. Esa acción crea una solicitud no confirmada y el stock permanece idéntico, incluso al abrir el enlace varias veces.
3. Un administrador puede ingresar, crear/publicar producto con imágenes Cloudinary y verlo en la tienda.
4. Un usuario no autenticado no puede leer pantallas privadas ni ejecutar sus mutaciones.
5. Dos confirmaciones simultáneas de la misma orden descuentan stock una sola vez.
6. Una orden con stock insuficiente no cambia parcialmente ni estado ni inventario y muestra un error accionable.
7. Cancelar una orden confirmada repone una vez; repetir la cancelación no cambia el stock.
8. Los precios persisten y totalizan exactamente, sin artefactos de coma flotante.
9. Producto despublicado o agotado se detecta al validar el carrito y no genera una solicitud inválida.
10. Los flujos críticos pasan pruebas unitarias, integración y E2E; build, lint y tipos pasan en CI.
11. Home, catálogo, producto y carrito cumplen navegación por teclado y no presentan errores críticos de accesibilidad.
12. Migraciones y despliegue en Railway pueden ejecutarse desde una base vacía y existe rollback operativo documentado.

## 7. Métricas operativas del lanzamiento

Sin incorporar analítica avanzada al producto, se verificará: disponibilidad del sitio, errores del flujo carrito→WhatsApp, solicitudes creadas por estado, fallos de confirmación por stock y errores Cloudinary. No se inferirá “mensaje enviado” ni “venta” a partir del redirect.

## 8. Supuestos y decisiones pendientes del negocio

Antes de cargar contenido real deben confirmarse, sin bloquear la arquitectura:

- número de WhatsApp y redacción final del mensaje;
- datos de contacto y texto exacto de envíos;
- política sobre mostrar productos agotados;
- catálogo/categorías iniciales, precios y stock de apertura;
- licencia o reemplazo vectorial del logo y derechos de las fotografías;
- qué condición operativa permite marcar una orden `COMPLETED`.
