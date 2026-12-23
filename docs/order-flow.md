# Flujo de carrito, solicitudes y pedidos

## Alcance implementado

El carrito continúa siendo local y no reserva inventario. Al continuar, el comprador informa nombre, teléfono y dirección de entrega, y el navegador envía al servidor esos datos junto con `{ productId, variantId?, quantity }` y una clave UUID de idempotencia. No se envían ni aceptan precios desde el cliente.

El servidor vuelve a consultar productos, publicación, categoría, precio, disponibilidad y configuración de WhatsApp. En una transacción crea una orden `AWAITING_CONTACT`, sus líneas con snapshots de nombre, identificador técnico interno y precio, el subtotal exacto en unidades menores y el primer evento del historial. Esta operación no modifica stock.

## Idempotencia

La UUID del navegador se persiste solamente como SHA-256. También se guarda un fingerprint SHA-256 del nombre, teléfono y carrito normalizados. Repetir concurrentemente la misma solicitud devuelve la orden existente; reutilizar la clave con otro contenido se rechaza. El número público usa el formato aleatorio `SA-XXXXXXXXXXXX` y tiene constraint único.

## WhatsApp

La solicitud conserva snapshots del número de destino y el texto introductorio. El mensaje incluye referencia, nombre, teléfono, dirección de entrega, productos, cantidades y total estimado. La UI permite volver a abrir WhatsApp o copiar el mensaje de la última solicitud de la pestaña.

Abrir `wa.me` no cambia el estado, no acredita el envío del mensaje, no reserva stock y no confirma una venta. No existe integración con WhatsApp Business API.

Cada línea incluye las características elegidas:

```text
• Anillo Aurora
  Talle: 16
  Piedra: Verde esmeralda
  Cantidad: 1
  Precio: $ 1.700
```

Las consultas desde la ficha (otra medida, otro largo, reposición, variante a consultar) sólo abren WhatsApp: no crean solicitud ni pedido.

## Variantes en el pedido

El servidor rechaza una variante inexistente, inactiva, archivada, de otro producto, agotada o a consultar, y un producto con variantes enviado sin elegir. El pedido congela nombre, SKU, características y precio. Confirmar descuenta el stock de esa variante; cancelar lo repone en la misma. Los pedidos anteriores siguen operando sobre el stock del producto.

## Datos personales mínimos

La petición actual requiere explícitamente nombre, teléfono y dirección de entrega para identificar, responder y coordinar la solicitud. No se guardan email, documento, datos de pago ni cuenta de comprador. Los registros anteriores a la migración pueden tener esos campos en `NULL`; las nuevas solicitudes los validan como obligatorios. Debe definirse una política operativa de retención antes del lanzamiento.

## Operación administrativa

- `AWAITING_CONTACT → CONFIRMED`: el administrador verificó el contacto; descuenta todos los ítems o ninguno.
- `CONFIRMED → COMPLETED`: registra finalización y no vuelve a modificar inventario.
- `AWAITING_CONTACT → CANCELLED`: cancela sin tocar inventario.
- `CONFIRMED → CANCELLED`: repone inventario exactamente una vez.

Confirmación y cancelación usan aislamiento `Serializable`, transición condicional, decrementos condicionados y movimientos con claves únicas. El panel permite buscar por referencia, nombre o teléfono, abrir WhatsApp y ejecutar sólo las acciones válidas para el estado actual.

## Migración

`20261124150000_order_requests` agrega campos de contacto, snapshots e idempotencia como columnas nullable para mantener compatibilidad con órdenes anteriores. Los casos de uso nuevos siempre las completan.

```bash
npm run db:generate
npm run db:migrate
# Railway / release:
npm run db:deploy
```

## Verificación

Las pruebas de integración usan PostgreSQL real y cubren creación duplicada concurrente, snapshots y totales de servidor, ausencia de descuento al iniciar, conflicto de idempotencia, confirmación concurrente, cancelación concurrente, reposición única, completado idempotente y rollback por falta de stock.
