# Arquitectura técnica — Siete Anillos

## 1. Propósito y principios

Siete Anillos será una única aplicación full-stack en Next.js App Router, desplegada en Railway y conectada a PostgreSQL. La misma aplicación servirá la tienda pública, el panel administrativo y las operaciones de servidor. Cloudinary será el único almacenamiento de imágenes de producto.

Principios:

- monolito modular, sin microservicios ni backend separado;
- componentes de servidor por defecto y componentes cliente sólo cuando haya interacción local;
- reglas de negocio independientes de React, HTTP, Prisma y Cloudinary;
- mutaciones sensibles únicamente en servidor;
- autorización verificada en cada operación, no sólo en la navegación;
- dinero con `BigInt` en unidades menores, nunca con `number` de JavaScript;
- inventario modificado sólo por servicios transaccionales e idempotentes;
- una apertura de WhatsApp es una intención de contacto, no una venta ni un mensaje verificado.

## 2. Contexto y límites

```text
Comprador ──HTTPS──> Next.js / tienda ──> PostgreSQL
                         │
                         └──redirección──> WhatsApp

Administrador ─HTTPS──> Next.js / admin ──> PostgreSQL
                              │
                              └──API firmada──> Cloudinary
```

No existe integración con la API de WhatsApp en el MVP. La aplicación crea una solicitud con un identificador, arma un mensaje y abre `wa.me`; no puede saber si el comprador envió ese mensaje. El administrador contrasta el identificador recibido por WhatsApp y confirma manualmente la orden.

## 3. Capas

| Capa | Responsabilidad | No debe hacer |
|---|---|---|
| Presentación | Rutas App Router, layouts, React Server Components, formularios, estados visuales y accesibilidad | Consultar Prisma directamente o decidir reglas de stock |
| Aplicación | Casos de uso: listar catálogo, guardar producto, iniciar solicitud, confirmar/cancelar/completar orden | Renderizar UI o depender de detalles HTTP |
| Dominio | Estados, transiciones, cálculo de totales, disponibilidad y reglas invariantes | Importar Next.js, Prisma o SDKs |
| Datos | Repositorios Prisma, mapeos y transacciones | Contener decisiones de interfaz |
| Validación | Esquemas Zod para bordes de entrada y variables de entorno | Reemplazar restricciones de base de datos |
| Auth | Sesión, login, `requireAdmin`, throttling y auditoría | Confiar sólo en middleware |
| Integraciones | Adaptadores Cloudinary y generador de enlace de WhatsApp | Filtrar objetos del proveedor hacia el dominio |

La dirección de dependencias es presentación → aplicación → dominio. Datos e integraciones implementan contratos consumidos por aplicación.

## 4. Estructura de carpetas propuesta

```text
/
├─ docs/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ (store)/
│  │  ├─ admin/
│  │  │  ├─ (auth)/login/
│  │  │  └─ (protected)/
│  │  ├─ api/auth/[...nextauth]/
│  │  ├─ layout.tsx
│  │  ├─ error.tsx
│  │  └─ not-found.tsx
│  ├─ modules/
│  │  ├─ catalog/
│  │  │  ├─ domain/
│  │  │  ├─ application/
│  │  │  ├─ data/
│  │  │  ├─ validation/
│  │  │  └─ ui/
│  │  ├─ cart/
│  │  ├─ orders/
│  │  ├─ inventory/
│  │  ├─ categories/
│  │  ├─ settings/
│  │  └─ auth/
│  ├─ components/
│  │  ├─ ui/                 # shadcn/ui, sin lógica de negocio
│  │  ├─ store/
│  │  └─ admin/
│  ├─ integrations/
│  │  ├─ cloudinary/
│  │  └─ whatsapp/
│  ├─ lib/
│  │  ├─ db.ts
│  │  ├─ env.ts
│  │  ├─ auth.ts
│  │  ├─ money.ts
│  │  └─ result.ts
│  ├─ styles/
│  └─ test/
├─ middleware.ts
└─ package.json
```

Los módulos exponen una API pública pequeña mediante archivos `index.ts`; no se permiten imports hacia carpetas internas de otro módulo. `src/components/ui` contiene primitivas visuales, no servicios ni consultas.

## 5. Rutas y estrategia de renderizado

### Tienda

| Ruta | Renderizado | Propósito |
|---|---|---|
| `/` | servidor, cacheable | inicio, destacados, categorías e información de marca |
| `/productos` | servidor según `searchParams` | catálogo, búsqueda, categoría y disponibilidad |
| `/categorias/[slug]` | servidor, cacheable | catálogo filtrado por categoría |
| `/productos/[slug]` | servidor, cacheable | detalle, galería, precio y disponibilidad |
| `/carrito` | cliente dentro de página servidor | editar cantidades e iniciar contacto |
| `/envios-y-contacto` | servidor, cacheable | cobertura nacional, contacto y condiciones informativas |

El carrito persiste localmente en el navegador y no reserva stock. Antes de iniciar contacto, el servidor vuelve a leer productos, precios, publicación y stock; nunca confía en los valores del cliente.

### Administración

| Ruta | Propósito |
|---|---|
| `/admin/login` | inicio de sesión |
| `/admin` | resumen operativo |
| `/admin/productos` y `/admin/productos/nuevo` | listado y alta |
| `/admin/productos/[id]` | edición, fotos, publicación, precio y stock |
| `/admin/categorias` | ABM y orden de categorías |
| `/admin/inventario` | existencias y ajustes manuales auditados |
| `/admin/pedidos` | solicitudes y órdenes por estado |
| `/admin/pedidos/[id]` | detalle y transiciones permitidas |
| `/admin/usuarios` | gestión privada de cuentas administradoras y credenciales |
| `/admin/configuracion` | número y texto base de WhatsApp |

Server Actions son la opción principal para formularios y mutaciones internas. Route Handlers quedan para Auth.js y cualquier callback HTTP que lo requiera. Toda acción hace: autenticar → autorizar → validar → ejecutar caso de uso → revalidar rutas afectadas.

## 6. Módulos y reglas centrales

### Catálogo y categorías

- Sólo productos `ACTIVE`, con categoría activa, aparecen públicamente.
- Un producto tiene una categoría en el MVP y múltiples imágenes ordenadas.
- Slugs son únicos y estables; los cambios se validan para evitar colisiones.
- La búsqueda cubre nombre y descripción mediante PostgreSQL; no se incorpora un motor externo.
- Precio y stock se obtienen del servidor. Un producto sin stock sigue siendo visible, rotulado como agotado, pero no se agrega al carrito.

### Carrito y WhatsApp

1. El navegador mantiene `{productId, variantId?, quantity}`.
2. Al continuar, el servidor valida nuevamente cada producto y cantidad.
3. En una transacción se crea una `Order` en `AWAITING_CONTACT` y sus `OrderItem` con nombre, identificador técnico interno y precio congelados; no se descuenta stock.
4. La respuesta contiene el número público de la orden y el enlace `wa.me` con mensaje codificado.
5. Abrir el enlace no cambia el estado. La UI debe decir “Continuar en WhatsApp”, no “Pedido confirmado”.
6. El administrador confirma sólo después de recibir/verificar el contacto.

Si no se puede crear la solicitud, no se abre WhatsApp. Las solicitudes abandonadas quedan claramente separadas de ventas confirmadas y pueden cancelarse manualmente.

### Orden e inventario

Transiciones válidas:

```text
AWAITING_CONTACT ──confirmar──> CONFIRMED ──completar──> COMPLETED
       │                            │
       └────────cancelar────────────┴────────> CANCELLED
```

- `AWAITING_CONTACT`: registro técnico de intención; no prueba envío ni venta y no afecta stock.
- `CONFIRMED`: el administrador verificó el pedido; el stock se descuenta exactamente una vez.
- `COMPLETED`: la operación fue finalizada fuera de la aplicación; no vuelve a modificar stock.
- `CANCELLED`: estado terminal. Si se cancela una orden ya confirmada, el stock se repone exactamente una vez en la misma transacción.

Confirmación transaccional e idempotente:

1. iniciar transacción con aislamiento `Serializable` y reintento acotado ante conflicto;
2. cambiar estado con una actualización condicional `AWAITING_CONTACT → CONFIRMED`;
3. por cada ítem, decrementar con condición `stockOnHand >= quantity`;
4. insertar movimiento `ORDER_CONFIRMATION` con clave única `(orderId, productId, type)`;
5. si falta stock o falla un movimiento, revertir toda la transacción;
6. una repetición encuentra la orden ya confirmada y devuelve éxito idempotente sin descontar nuevamente.

La cancelación de una orden confirmada sigue el patrón inverso con movimiento `ORDER_CANCELLATION`. Los ajustes manuales exigen cantidad delta distinta de cero, motivo y administrador responsable. Nunca se edita stock sin un movimiento de inventario asociado.

## 7. Componentes reutilizables

Tienda: `SiteHeader`, `MobileNavigation`, `SearchField`, `CategoryPill`, `ProductGrid`, `ProductCard`, `ProductGallery`, `Price`, `StockBadge`, `QuantitySelector`, `CartDrawer/CartSummary`, `WhatsAppContinuation`, `EmptyState`, `SiteFooter`.

Administración: `AdminShell`, `AdminSidebar`, `DataTable`, `FilterBar`, `ProductForm`, `CategoryForm`, `ImageUploader`, `MoneyField`, `StockAdjustmentDialog`, `OrderStatusBadge`, `OrderTimeline`, `ConfirmOrderDialog`.

Compartidos: primitivas shadcn/ui, `FormField`, `SubmitButton`, `Pagination`, `Alert`, `ConfirmDialog`, `ErrorSummary` y `Skeleton`. Los componentes de negocio viven en su módulo; no se crea una biblioteca global prematuramente.

## 8. Autenticación, autorización y seguridad

- Auth.js con proveedor de credenciales para administradores y sesión JWT firmada/cifrada en cookie; alta de administradores fuera de la UI pública mediante seed/comando operativo.
- Contraseñas con Argon2id y parámetros versionados; nunca logs, texto plano ni recuperación insegura.
- Cookies `HttpOnly`, `Secure` en producción, `SameSite=Lax` y expiración acotada. `requireAdmin()` vuelve a comprobar en DB que la cuenta esté activa y que el token no sea anterior a `password_changed_at`, para permitir revocación.
- `middleware` puede redirigir por experiencia, pero cada Server Action y consulta administrativa llama `requireAdmin()`.
- Login con respuesta genérica, throttling persistente por hash de identidad/IP y registro de eventos de seguridad sin secretos.
- Zod en todas las entradas; allowlists para estados, tipos MIME y transiciones.
- Protección CSRF provista por el flujo de sesión/origen de Auth.js y verificación de origen en mutaciones sensibles.
- Cloudinary: credenciales sólo en servidor, carga firmada, límite de tamaño y formatos permitidos; guardar `publicId`, dimensiones y URL, no confiar en una URL enviada por el cliente.
- CSP, HSTS y headers de seguridad; no renderizar HTML arbitrario desde descripciones.
- Variables validadas al iniciar. `.env*`, hashes, tokens y claves no se versionan ni se imprimen.
- Consultas Prisma parametrizadas; errores públicos genéricos y logs estructurados con `requestId`, sin datos sensibles.
- Backup de PostgreSQL y restauración probada antes de producción. Cloudinary requiere política de respaldo/retención acordada con el negocio.

## 9. Rendimiento, cache y operación

- Server Components reducen JavaScript público; imágenes con `next/image` y transformaciones Cloudinary.
- Catálogo e inicio se cachean con tags; mutaciones revalidan `products`, `categories` y slugs afectados.
- Carrito, login, admin y datos de órdenes son dinámicos y no se cachean públicamente.
- Paginación en catálogo y tablas administrativas; índices según `database-design.md`.
- Railway ejecuta migraciones como paso de release, no durante cada request. Una sola conexión Prisma por proceso y pool dimensionado al plan.
- Endpoint de salud sólo comprueba disponibilidad básica; logs distinguen despliegue, fallo de DB e integración externa.

## 10. Estrategia de pruebas

- **Unitarias (Vitest):** cálculo con BigInt, estados y transiciones, generador WhatsApp, disponibilidad y esquemas Zod.
- **Integración (Vitest + PostgreSQL real aislado):** repositorios, constraints y servicios de confirmación/cancelación; dos confirmaciones concurrentes; stock insuficiente; rollback; idempotencia.
- **Componentes (Testing Library):** formularios, carrito, estados vacíos/errores y accesibilidad básica.
- **E2E (Playwright):** navegación, búsqueda, carrito → WhatsApp sin descuento, login admin, CRUD principal, confirmación con descuento único y cancelación con reposición única.
- **Calidad:** TypeScript estricto, ESLint, formato, pruebas y build en CI. No mockear Prisma en las pruebas que validan concurrencia.

## 11. Decisiones registradas

1. Monolito modular Next.js: menor costo operativo y separación suficiente para el MVP.
2. PostgreSQL + Prisma: consistencia relacional y transacciones para stock.
3. `bigint` en unidades menores para UYU: precisión exacta y snapshots históricos; serialización como string.
4. Carrito local sin reserva: coincide con el flujo WhatsApp y evita inventario retenido.
5. Solicitud previa al redirect con estado explícito: permite correlación sin afirmar que hubo mensaje.
6. Una categoría por producto. El stock es del producto si es simple y de la variante si tiene variantes; nunca de ambos.
7. Variantes (decisión del responsable, diciembre de 2026): las reglas de selección, precio y disponibilidad son puras en `src/modules/catalog/variants.ts`; el borrador del editor, en `src/modules/admin/variant-draft.ts`; la escritura transaccional, en `src/modules/persistence/variant-service.ts`.
8. Los filtros del catálogo viven en la URL (`q`, `categoria`, `material`, `talle`, `piedra`, `desde`, `hasta`, `disponibles`, `orden`): se comparten y se conservan al volver. `?variante=<id>` abre una ficha ya configurada.
9. Los diálogos usan `<dialog>` nativo (`src/components/ui/sheet.tsx`), sin dependencias nuevas.
10. Las transacciones `Serializable` reintentan conflictos con espera aleatoria (`src/modules/persistence/transaction.ts`), incluidos los que aparecen al cerrar la transacción.
