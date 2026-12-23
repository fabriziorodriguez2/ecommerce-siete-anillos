# Catálogo persistente e imágenes

## Resultado

La tienda pública y el panel administrativo comparten PostgreSQL como única fuente de verdad. Las rutas públicas sólo exponen categorías activas y productos `ACTIVE`; precio, material, destacado y disponibilidad se derivan de datos persistidos. La disponibilidad se calcula con el stock del producto simple o de sus variantes activas y el carrito sigue sin reservar inventario.

El panel permite crear, editar, publicar, despublicar, archivar y eliminar productos sin historial. Las categorías admiten alta, edición, activación y eliminación cuando no contienen productos. Un producto con ítems de pedido o movimientos de inventario no puede eliminarse: debe archivarse para conservar las referencias.

## Inventario

Los ajustes pasan exclusivamente por `adjustInventory`, dentro de una transacción `Serializable`. Cada formulario recibe una clave UUID estable para que un reintento de la misma operación sea idempotente. El decremento es condicionado, la base aplica `CHECK (stock_on_hand >= 0)` y el movimiento con su motivo se crea en la misma transacción.

### Stock y variantes

Al activar variantes, las unidades existentes quedan "sin asignar" y se reparten explícitamente (`STOCK_TRANSFER`): la suma no cambia. Mientras haya unidades sin asignar no se puede cargar por encima de ellas. Sin unidades pendientes, un aumento o una baja es un `MANUAL_ADJUSTMENT` con motivo. Desactivar variantes devuelve sus unidades al producto. Una variante con historial se archiva; sin historial, se elimina. El guardado compara el stock que veía el formulario con el actual y rechaza ediciones desactualizadas.

## Cloudinary

Las cargas se ejecutan en el servidor con el SDK firmado. Se aceptan JPG, PNG, WebP y AVIF, una imagen por carga de hasta 6 MB. Se guardan `public_id`, URL HTTPS, dimensiones, formato, texto alternativo y orden. La entrega pública agrega transformaciones `f_auto`, `q_auto`, `c_limit` y ancho limitado.

Variables requeridas para cargar o eliminar imágenes:

```env
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
```

Las credenciales son sólo de servidor. No deben usar preset sin firma ni exponerse con prefijo `NEXT_PUBLIC_`.

## Migraciones y comandos

La migración `20261124120000_add_product_material` agrega el enum de material y su índice. En desarrollo:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

En Railway, ejecutar como release step:

```bash
npm run db:deploy
```

No usar `db push` ni `migrate reset` en staging o producción.

## Verificación

La suite unitaria valida archivos, materiales, importes y las interacciones existentes. La suite de integración usa PostgreSQL real para constraints, ajustes idempotentes, stock no negativo, concurrencia de órdenes, visibilidad pública, búsqueda, metadata/reordenamiento de imágenes y borrado protegido. Cloudinary se reemplaza por un puerto falso únicamente en integración para no hacer llamadas externas.

## Pendientes operativos

- Configurar credenciales Cloudinary por ambiente y ejecutar un smoke test firmado en staging.
- Definir una tarea de reconciliación para reintentar eliminaciones Cloudinary que fallen después de quitar la referencia de PostgreSQL.
- Reemplazar las imágenes editoriales demostrativas del hero y colecciones cuando la marca entregue material aprobado.
- El flujo de solicitudes está documentado en `docs/order-flow.md`; abrir `wa.me` no confirma envío ni venta.
