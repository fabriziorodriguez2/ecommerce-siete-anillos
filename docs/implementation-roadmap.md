# Roadmap de implementación — Siete Anillos

## 1. Estrategia

Construir por cortes verticales verificables, estabilizando primero las decisiones que condicionan consistencia y seguridad. Cada fase termina con criterios comprobables; no se empieza el siguiente bloque crítico con migraciones, tipos o tests en rojo.

No se desarrolla en este documento una estimación de calendario: depende de disponibilidad, contenido y validación del negocio. El orden sí es vinculante.

## 2. Fase 0 — Decisiones y preparación

### Trabajo

- validar alcance y decisiones pendientes de `product-requirements.md`;
- confirmar que la raíz definitiva del proyecto será la raíz del repositorio y reubicar materiales sólo en una tarea explícita;
- obtener logo apto para web, permisos de fotografías, número WhatsApp y textos reales;
- registrar versiones de Node/package manager y variables por ambiente;
- acordar estrategia de ambientes: local, preview/staging y producción.

### Salida / aceptación

- responsables del contenido identificados;
- lista de variables sin valores secretos documentada;
- número y copy de WhatsApp aprobados;
- no quedan decisiones que alteren entidades del MVP (en especial variantes o datos del comprador).

## 3. Fase 1 — Fundación técnica y CI

### Trabajo

- inicializar Next.js App Router, TypeScript estricto, Tailwind y shadcn/ui;
- configurar aliases, ESLint, formato, Vitest, Testing Library y Playwright;
- establecer estructura modular y validación tipada de entorno;
- crear pipeline: install bloqueado, lint, typecheck, unit/integration, build;
- preparar Railway/PostgreSQL para staging sin desplegar aún producción;
- headers de seguridad, manejo de error y logging estructurado mínimo.

### Salida / aceptación

- `dev`, `lint`, `typecheck`, `test` y `build` funcionan desde clon limpio;
- CI falla ante error de tipos/test y no expone secretos;
- página mínima y health check se ejecutan en staging;
- no hay lógica de negocio en componentes base.

## 4. Fase 2 — Datos, migraciones y reglas de dominio

### Trabajo

- implementar esquema de `database-design.md` y primera migración;
- agregar constraints SQL que Prisma no modele;
- seed idempotente para primer admin, configuración y datos de desarrollo claramente ficticios;
- implementar tipos de dinero, estados, transiciones y contratos de repositorio;
- implementar servicios transaccionales de stock/orden;
- crear factories y PostgreSQL aislado para tests.

### Salida / aceptación

- migración aplica desde DB vacía y rollback operativo está documentado;
- unitarias cubren dinero/transiciones;
- integración demuestra: confirmación única, concurrencia, stock insuficiente, rollback multítem y reposición única;
- ningún camino de aplicación escribe `stock_on_hand` sin movimiento.

## 5. Fase 3 — Autenticación y shell administrativo

### Trabajo

- Auth.js credenciales, Argon2id, sesión JWT en cookie y expiración;
- `requireAdmin()` en servidor, protección de rutas y throttling persistente;
- seed/comando seguro para alta inicial, sin registro público;
- layout, navegación admin, manejo 401/403 y cierre de sesión;
- auditoría mínima de login y mutaciones críticas.

### Salida / aceptación

- usuario anónimo no accede ni ejecuta Server Actions privadas;
- mensajes de login no permiten enumerar cuentas;
- cookies y headers son correctos en staging HTTPS;
- sesiones de admin desactivado/expirado dejan de autorizar;
- E2E cubre login correcto, incorrecto, logout y acceso directo bloqueado.

## 6. Fase 4 — Catálogo administrativo e imágenes

### Trabajo

- ABM de categorías con reglas de desactivación;
- alta/edición/archivo/publicación de productos;
- campos exactos de precio UYU y ajuste inicial/manual de stock;
- integración Cloudinary firmada, validación de MIME/tamaño, orden, alt y limpieza segura;
- tablas, filtros, paginación y estados de formularios.

### Salida / aceptación

- admin puede crear categoría y producto, cargar/reordenar fotos y publicarlo;
- SKU/slug duplicados y entradas inválidas muestran error útil;
- ajuste de stock exige motivo y crea un único movimiento;
- producto referenciado se archiva, no destruye historia;
- fallo de Cloudinary/DB no deja el producto en estado engañoso y existe estrategia para huérfanos.

## 7. Fase 5 — Tienda pública

### Trabajo

- tokens visuales, tipografía y primitivas accesibles;
- header/footer, home, catálogo, filtros, búsqueda, categorías y detalle;
- metadata, sitemap, estados agotado/vacío/error y optimización Cloudinary;
- cache tags y revalidación desde mutaciones admin;
- pruebas responsive, teclado, contraste y rendimiento.

### Salida / aceptación

- sólo activos/categorías activas aparecen;
- búsqueda/filtros viven en URL y paginan correctamente;
- cambios admin se reflejan tras revalidación;
- imágenes no deforman ni causan CLS relevante;
- rutas principales cumplen la dirección visual y no tienen errores críticos de accesibilidad.

## 8. Fase 6 — Carrito y WhatsApp

### Trabajo

- store local del carrito versionado y tolerante a datos obsoletos;
- resumen, cantidades, remoción y total estimado;
- validación servidor y creación transaccional de solicitud/snapshots;
- generador `wa.me` con número y texto configurados, encoding y límites prácticos;
- copia explícita sobre no confirmación/no reserva.

### Salida / aceptación

- precio/stock manipulados en cliente no se aceptan;
- abrir WhatsApp crea `AWAITING_CONTACT` y no cambia stock;
- mensaje contiene referencia, líneas y total exactos;
- agotados/despublicados se bloquean con recuperación clara;
- repetir apertura no transforma la solicitud en confirmada ni venta.

## 9. Fase 7 — Operación de pedidos e inventario

### Trabajo

- listado, filtros, detalle y timeline de solicitudes/órdenes;
- confirmar, cancelar y completar con diálogos que expliquen efectos;
- vista de inventario y movimientos auditables;
- dashboard con conteos separados por estado, sin llamar venta a solicitudes;
- revalidación y logs de operaciones críticas.

### Salida / aceptación

- confirmación descuenta una vez o revierte todo;
- cancelación desde confirmado repone una vez; desde pendiente no cambia stock;
- transiciones inválidas son rechazadas en dominio y UI;
- la UI diferencia inequívocamente contacto no verificado, confirmado y completado;
- suite E2E recorre solicitud → confirmación → completado y solicitud → cancelación.

## 10. Fase 8 — Endurecimiento y lanzamiento

### Trabajo

- revisión de seguridad, privacidad, accesibilidad y contenido;
- pruebas de carga razonables sobre catálogo, login y confirmación concurrente;
- verificar CSP/HSTS, rate limits, secretos, logs y robots del admin;
- backup y restauración ensayada; migración de staging igual a producción;
- smoke tests postdeploy y runbook de incidentes/rollback;
- carga final del catálogo y control visual con dispositivos reales.

### Salida / aceptación

- todos los criterios de aceptación del PRD pasan y quedan evidenciados;
- cero vulnerabilidades críticas conocidas en dependencias/flujo revisado;
- restore probado y responsables de incidentes definidos;
- producción tiene dominio/HTTPS, DB, Cloudinary y variables correctas;
- smoke test confirma tienda, login, carga de imagen y flujo completo sin afectar stock prematuramente.

## 11. Matriz mínima de pruebas críticas

| Flujo | Unit | Integración DB | Componente | E2E |
|---|:---:|:---:|:---:|:---:|
| Dinero/totales | ✓ | ✓ |  | ✓ |
| Buscar/filtrar catálogo | ✓ | ✓ | ✓ | ✓ |
| Persistencia del carrito | ✓ |  | ✓ | ✓ |
| Crear solicitud | ✓ | ✓ | ✓ | ✓ |
| Confirmar concurrentemente | ✓ | ✓ |  | ✓ |
| Cancelar y reponer | ✓ | ✓ | ✓ | ✓ |
| Auth/autorización | ✓ | ✓ | ✓ | ✓ |
| Carga Cloudinary | ✓ adaptador | ✓ metadata | ✓ | ✓ staging |

## 12. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Confundir redirect con venta | métricas y stock incorrectos | estado `AWAITING_CONTACT`, copy explícito, confirmación manual |
| Doble clic/reintento/concurrencia | stock duplicado | transición condicional, aislamiento serializable, claves únicas y tests reales |
| Venta por WhatsApp fuera del sistema | stock desalineado | proceso operativo: registrar/confirmar toda venta y ajustes auditados |
| Fotos heterogéneas/pesadas | percepción y rendimiento | guía fotográfica, transformaciones Cloudinary, límites y revisión editorial |
| Logo raster sin variantes | mala calidad/contraste | obtener archivo vectorial autorizado antes del lanzamiento |
| Falta de datos de envío/WhatsApp | bloquea contenido/conversión | cerrar Fase 0 con dueño y copy aprobados |
| Sesión o mutación protegida sólo en UI | acceso no autorizado | `requireAdmin()` en cada caso de uso y tests de bypass |
| Migración destructiva | pérdida/caída | expand/contract, backup, staging y runbook |
| Límites de conexiones Railway | errores bajo carga | pool acotado, singleton Prisma, métricas y plan acorde |
| Enlace WhatsApp demasiado largo | mensaje truncado o UX pobre | copy compacto, límites de carrito y prueba multidispositivo antes de fijarlos |

## 13. Orden recomendado resumido

1. cerrar contenido y decisiones;
2. fundación/CI;
3. datos y reglas transaccionales;
4. autenticación;
5. catálogo admin + Cloudinary;
6. tienda pública;
7. carrito + solicitud WhatsApp;
8. gestión de órdenes/inventario;
9. hardening y producción.

La consistencia de inventario se implementa y prueba antes de conectar el CTA público; el diseño público no debe ocultar riesgos de dominio aún no resueltos.

