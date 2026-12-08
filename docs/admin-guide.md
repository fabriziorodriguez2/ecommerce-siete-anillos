# Guía del panel administrativo

## Acceso

Ingresar en `/admin/login` con la cuenta entregada por un canal seguro. No compartir usuario ni contraseña. Cerrar sesión al terminar, especialmente en equipos compartidos. No existe registro público ni recuperación automática de contraseña; ante pérdida o sospecha de acceso, contactar al responsable técnico.

## Resumen

`/admin` muestra actividad y accesos directos. Los valores provienen de PostgreSQL. Si aparece un error, no repetir acciones críticas compulsivamente: registrar la hora y comunicarla al soporte.

## Productos

- Crear en `/admin/productos/nuevo` con nombre, categoría, material, descripción, precio en pesos, stock inicial y fotografías. El slug (parte de la URL) es opcional: si queda vacío se genera desde el nombre.
- El precio se escribe en pesos, sin puntos de miles; los centésimos van con coma (`1350,50`). Se guarda en centésimos enteros.
- El stock inicial queda registrado como movimiento “saldo inicial”. Después, el stock sólo se cambia desde Inventario.
- `Borrador` no aparece en la tienda; `Publicado` sí; `Archivado` conserva historial y deja de venderse. Los cambios se ven en la tienda apenas se guardan.
- Un producto publicado con stock 0 se muestra como “Agotado” y no se puede agregar al carrito.
- “Destacado” controla la sección destacadas de la home, no la disponibilidad.
- Al crear el producto se abre su edición para cargar fotografías: se pueden elegir hasta 10 por vez (JPEG, PNG, WebP o AVIF, hasta 6 MB cada una). La primera es la portada; “Usar de portada” cambia cuál, y las flechas reordenan el resto.
- Un producto con historial no debe eliminarse: archivarlo.

No publicar datos demostrativos ni descripciones sin aprobación comercial.

## Categorías

Crear/editar en `/admin/categorias`. El slug forma parte de la URL pública y debe ser corto, minúsculo y estable. Desactivar una categoría la retira de la navegación pública. Una categoría con productos no se elimina; primero se debe decidir el destino de esos productos.

## Inventario

Todo cambio se hace en `/admin/inventario` mediante “Nuevo ajuste”:

- cantidad positiva para ingreso;
- cantidad negativa para corrección/salida manual;
- motivo concreto y auditable.

El sistema impide stock negativo. El carrito no reserva stock. No usar ajustes manuales para reemplazar la confirmación/cancelación normal de pedidos: esas acciones crean sus propios movimientos idempotentes.

## Solicitudes y pedidos

1. Una solicitud nueva aparece como `Contacto no verificado`; todavía no es una venta y no descuenta stock.
2. Abrir WhatsApp sólo ayuda a contactar: no demuestra que el mensaje se envió.
3. Confirmar únicamente después de verificar el contacto. La confirmación descuenta todos los ítems o ninguno.
4. Marcar completada cuando el proceso comercial finalizó; no cambia stock otra vez.
5. Cancelar una solicitud no confirmada no toca stock. Cancelar una confirmada repone exactamente una vez.

Siempre ingresar un motivo útil. Si falta stock al confirmar, revisar inventario y contacto; no crear stock ficticio para forzar la operación.

## Configuración

En `/admin/configuracion`, ingresar el número de WhatsApp con código de país y sólo dígitos, sin `+`, espacios ni guiones. El texto introductorio debe estar aprobado por el negocio. Cada solicitud conserva un snapshot: cambiar la configuración no modifica solicitudes anteriores.

## Rutina recomendada

- Diario: solicitudes nuevas, stock bajo y errores reportados.
- Al recibir mercadería: ajuste positivo con referencia del ingreso.
- Al corregir inventario: conteo físico y motivo específico.
- Antes de publicar: revisar foto, nombre, material, precio, stock, categoría y vista mobile.
- Semanal: pedidos pendientes antiguos y productos sin foto.

## Qué no hace el sistema

No procesa pagos, no calcula envíos, no automatiza WhatsApp, no crea cuentas de clientes y no confirma ventas al abrir un enlace. No almacenar datos personales adicionales en descripciones, motivos o nombres de productos.
