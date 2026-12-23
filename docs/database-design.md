# Diseño de base de datos — Siete Anillos

## 1. Convenciones

- PostgreSQL administrado en Railway y Prisma como ORM/migraciones.
- Identificadores internos `UUID`; número público de orden separado, legible y único.
- Fechas `timestamptz`, guardadas en UTC y presentadas en `America/Montevideo`.
- Dinero en unidades menores mediante PostgreSQL `bigint` / Prisma `BigInt`; se recibe, calcula y serializa como string/BigInt, nunca como `number`.
- Cantidades y stock `integer` con constraints `>= 0`.
- Nombres de tabla/columna en `snake_case`; enums controlados por migración.
- `created_at` y `updated_at` en entidades mutables. Borrado lógico/estado para datos con historia.

## 2. Modelo conceptual

```text
Category 1 ─── n Product 1 ─── n ProductImage
                       │
                       ├── n OrderItem n ─── 1 Order ─── n OrderStatusEvent
                       │                         │
                       └── n InventoryMovement ─┘

AdminUser 1 ─── n InventoryMovement
AdminUser 1 ─── n OrderStatusEvent
AdminUser 1 ─── n AdminAuditEvent
AppSetting (singleton lógico)
AuthThrottle (sin relación de negocio)
```

## 3. Entidades

### `admin_users`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `email` | varchar(320) | único sobre valor normalizado |
| `name` | varchar(120) | requerido |
| `password_hash` | text | Argon2id, requerido |
| `is_active` | boolean | default true |
| `password_changed_at` | timestamptz | invalida sesiones anteriores si aplica |
| `last_login_at` | timestamptz nullable | último acceso correcto; no se infiere de intentos fallidos |
| timestamps | timestamptz | requeridos |

No hay UI pública de registro. El MVP tiene un único rol efectivo `ADMIN`; no se agrega RBAC sin necesidad.

### `admin_audit_events`

Registro append-only de altas, ediciones, activaciones/desactivaciones, cambios y restablecimientos de contraseña e inicios de sesión. Guarda actor, cuenta afectada, acción y fecha; nunca contraseñas, tokens ni contenido sensible.

### `auth_throttles`

Clave hasheada derivada de email normalizado e IP, ventana, contador y `blocked_until`. Sirve exclusivamente para limitar intentos; TTL/limpieza periódica y sin email/IP en claro.

### `categories`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `name` | varchar(100) | requerido |
| `slug` | varchar(120) | único |
| `description` | text nullable | opcional |
| `is_active` | boolean | default true |
| `sort_order` | integer | default 0 |
| timestamps | timestamptz | requeridos |

Una categoría con productos no se elimina físicamente; se desactiva.

### `products`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `category_id` | uuid | FK restrict a `categories` |
| `sku` | varchar(64) | único, generado en servidor y conservado sólo por compatibilidad interna |
| `name` | varchar(160) | requerido |
| `slug` | varchar(180) | único |
| `description` | text | requerido según validación editorial |
| `price_minor` | bigint | unidades menores, check `>= 0` |
| `currency` | char(3) | check `UYU` en MVP |
| `stock_on_hand` | integer | check `>= 0` |
| `status` | enum | `DRAFT`, `ACTIVE`, `ARCHIVED` |
| `is_featured` | boolean | default false |
| timestamps | timestamptz | requeridos |

`ARCHIVED` preserva referencias históricas. Con `has_variants = true`, `stock_on_hand` son unidades sin asignar y no se venden. `collection_id`, `compare_at_price_minor`, `inquiry_enabled` e `inquiry_message` son opcionales o tienen valor por defecto.

### Variantes

| Tabla | Contenido | Garantías |
|---|---|---|
| `product_options` | característica: `RING_SIZE`, `LENGTH`, `COLOR` o `CUSTOM` | nombre único por producto |
| `product_option_values` | valor, color hexadecimal y foto de muestra | etiqueta única por característica |
| `product_variants` | combinación: precio, precio anterior, SKU, stock, disponibilidad, activa/archivada | `(product_id, combination_key)` único; SKU único; stock y precio `>= 0`; archivada implica inactiva y sin stock |
| `product_variant_values` | valor elegido de cada característica | FKs compuestas: no admite valores de otra característica o producto |
| `product_variant_images` | fotos de la combinación | FK compuesta: sólo fotos del mismo producto |

`collections`, `size_guide_settings` y `ring_size_equivalences` completan el modelo. La base rechaza una equivalencia cuya circunferencia no corresponda a π × diámetro (tolerancia 0,6 mm).

### `product_images`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `product_id` | uuid | FK cascade al producto sólo si éste fuese eliminable |
| `cloudinary_public_id` | varchar(255) | único |
| `secure_url` | text | requerido |
| `alt_text` | varchar(240) | requerido para imágenes informativas |
| `width`, `height` | integer | positivos |
| `format` | varchar(20) | allowlist |
| `sort_order` | integer | default 0 |
| `created_at` | timestamptz | requerido |

Unique recomendado `(product_id, sort_order)` si el reordenamiento usa actualización transaccional; de lo contrario índice no único y normalización en servicio.

### `orders`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `public_number` | varchar(24) | único, no secuencial predecible |
| `customer_name` | varchar(100) nullable histórico | obligatorio para solicitudes nuevas |
| `customer_phone` | varchar(20) nullable histórico | 8–15 dígitos para solicitudes nuevas |
| `customer_address` | varchar(240) nullable histórico | obligatorio para solicitudes nuevas |
| `request_key_hash` | char(64) nullable, único | SHA-256 de la clave de idempotencia |
| `request_fingerprint` | char(64) nullable | detecta reutilización de clave con otro contenido |
| `status` | enum | `AWAITING_CONTACT`, `CONFIRMED`, `COMPLETED`, `CANCELLED` |
| `currency` | char(3) | `UYU` |
| `subtotal_minor` | bigint | unidades menores, check `>= 0`, suma congelada |
| `whatsapp_phone_snapshot` | varchar(20) | destino usado al crear |
| `whatsapp_intro_snapshot` | varchar(500) nullable histórico | texto base usado al crear |
| `confirmed_at` | timestamptz nullable | sólo confirmada/completada/cancelada desde confirmada |
| `completed_at` | timestamptz nullable | sólo completada |
| `cancelled_at` | timestamptz nullable | sólo cancelada |
| `created_at`, `updated_at` | timestamptz | requeridos |

No se almacena “mensaje enviado”, porque la aplicación no puede comprobarlo. Por decisión explícita del responsable del producto se guardan nombre, teléfono y dirección de entrega para precargar la consulta de WhatsApp. No se recolectan email, documento ni datos de pago.

### `order_items`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `order_id` | uuid | FK restrict/cascade controlado |
| `product_id` | uuid | FK restrict |
| `sku_snapshot` | varchar(64) | requerido |
| `name_snapshot` | varchar(160) | requerido |
| `unit_price_minor` | bigint | unidades menores, check `>= 0` |
| `quantity` | integer | check `> 0` |
| `line_total_minor` | bigint | unidades menores, check `>= 0` |

Una línea por variante (`unique (order_id, variant_id)`) y una por producto simple (índice único parcial sobre `(order_id, product_id)` con `variant_id IS NULL`). `options_snapshot` congela las características elegidas; los pedidos anteriores lo tienen en `NULL`. Los totales se calculan en servidor y la DB protege rango/precisión.

### `order_status_events`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `order_id` | uuid | FK restrict |
| `from_status` | enum nullable | null para creación |
| `to_status` | enum | requerido |
| `admin_user_id` | uuid nullable | null en creación pública |
| `reason` | varchar(500) nullable | requerido cuando corresponda |
| `created_at` | timestamptz | requerido |

Es append-only y aporta trazabilidad; el estado actual vive en `orders`.

### `inventory_movements`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | uuid | PK |
| `product_id` | uuid | FK restrict |
| `order_id` | uuid nullable | FK restrict |
| `admin_user_id` | uuid nullable | actor del ajuste/confirmación |
| `type` | enum | `OPENING_BALANCE`, `MANUAL_ADJUSTMENT`, `ORDER_CONFIRMATION`, `ORDER_CANCELLATION` |
| `quantity_delta` | integer | check `<> 0` |
| `balance_after` | integer | check `>= 0` |
| `reason` | varchar(500) nullable | obligatorio para ajuste manual |
| `idempotency_key` | varchar(200) | único |
| `created_at` | timestamptz | requerido |

`STOCK_TRANSFER` registra pares que reparten unidades entre el producto y sus variantes: el par suma cero. `variant_id` identifica la variante afectada.

Para una línea de orden, la clave se deriva de `order:{orderId}:product:{productId}:{type}`. Para ajustes manuales, la acción genera UUID. La tabla es append-only.

### `app_settings`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | smallint | PK, check `id = 1` |
| `whatsapp_phone` | varchar(20) | dígitos en formato internacional |
| `whatsapp_intro` | varchar(500) | texto plano |
| `updated_by` | uuid | FK a admin |
| `updated_at` | timestamptz | requerido |

El singleton evita un sistema genérico clave/valor sin tipos.

## 4. Índices y constraints

- únicos: email normalizado, identificador técnico interno de producto, slugs, `public_number`, `cloudinary_public_id`, `idempotency_key`, `(order_id, product_id)`;
- catálogo: `(status, category_id, created_at desc)`, `(is_featured, status)` y búsqueda textual GIN sólo si `ILIKE` deja de ser suficiente;
- imágenes: `(product_id, sort_order)`;
- órdenes: `(status, created_at desc)` y `public_number`;
- movimientos: `(product_id, created_at desc)`, `(order_id, type)`;
- eventos: `(order_id, created_at)`;
- checks de dinero/cantidades, moneda y singleton creados en migración SQL cuando Prisma no los exprese completamente.

Los índices se confirman con consultas reales; no se agrega indexación especulativa amplia.

## 5. Transacciones e idempotencia

### Crear solicitud

En una transacción corta: leer/validar productos activos, comprobar cantidades contra `stock_on_hand`, calcular con BigInt en unidades menores, insertar orden, ítems y evento inicial. No se actualiza inventario. El stock puede cambiar antes de confirmar y eso es aceptado por el modelo sin reserva.

### Confirmar

- aislamiento `Serializable` con reintentos acotados para errores serializables;
- transición condicional del estado esperado;
- decrementos atómicos condicionados por stock suficiente;
- un movimiento por producto simple o variante con clave única;
- evento de estado y `confirmed_at` en la misma transacción;
- cualquier fallo revierte todo.

Una repetición sobre `CONFIRMED`/`COMPLETED` devuelve el resultado existente; sobre `CANCELLED` falla por transición inválida. La semántica exacta evita convertir errores reales en falsos éxitos.

### Cancelar

- desde `AWAITING_CONTACT`: cambia estado y agrega evento, sin inventario;
- desde `CONFIRMED`: transición, incremento y movimientos `ORDER_CANCELLATION` en una transacción;
- desde `COMPLETED` o `CANCELLED`: no permitido/idempotente según estado, nunca doble reposición.

## 6. Integridad, retención y privacidad

- Pedidos, ítems, eventos y movimientos no se eliminan desde la aplicación.
- Productos/categorías referenciados se archivan o desactivan.
- Las snapshots preservan el precio y nombre históricos aunque el catálogo cambie.
- Se recolectan nombre, teléfono y dirección de entrega para identificar, responder y coordinar la solicitud; debe definirse retención antes de producción.
- Backups automáticos según plan Railway, restauración ensayada y migraciones hacia adelante con backup previo a cambios destructivos.
- Eliminación Cloudinary se coordina: primero se quita la referencia de forma consistente y luego se ejecuta limpieza reintentable; los fallos no deben romper el catálogo.

## 7. Validaciones de aceptación de datos

- ningún precio o total exhibe errores de coma flotante;
- no existen stock ni cantidades negativas;
- cada cambio de `stock_on_hand` tiene exactamente un movimiento coherente;
- confirmar dos veces o en concurrencia no duplica movimientos;
- una falla a mitad de varios ítems deja todos los saldos intactos;
- los ítems históricos sobreviven a edición/archivo del producto;
- estados inválidos son rechazados aunque se invoque el servicio fuera de la UI;
- no hay campo que afirme envío de WhatsApp sin evidencia externa.

