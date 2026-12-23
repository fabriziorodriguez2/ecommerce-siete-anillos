# Guía del panel administrativo

## Acceso

Ingresar en `/admin/login` con la cuenta entregada por un canal seguro. No compartir usuario ni contraseña. Cerrar sesión al terminar, especialmente en equipos compartidos. No existe registro público ni recuperación automática de contraseña; ante pérdida o sospecha de acceso, contactar al responsable técnico.

## Resumen

`/admin` muestra actividad y accesos directos. Los valores provienen de PostgreSQL. Si aparece un error, no repetir acciones críticas compulsivamente: registrar la hora y comunicarla al soporte.

## Productos

- Crear en `/admin/productos/nuevo` con nombre, categoría, material, descripción, precio en pesos, stock inicial y fotografías. La dirección web es opcional: si queda vacío se genera desde el nombre.
- El precio se escribe en pesos, sin puntos de miles; los centésimos van con coma (`1350,50`). Se guarda en centésimos enteros.
- El stock inicial queda registrado como movimiento “saldo inicial”. Después, el stock de un producto simple se cambia desde Inventario; el de uno con variantes, desde Inventario o desde su tabla de combinaciones.
- `Borrador` no aparece en la tienda; `Publicado` sí; `Archivado` conserva historial y deja de venderse. Los cambios se ven en la tienda apenas se guardan.
- Un producto publicado con stock 0 se muestra como “Agotado” y no se puede agregar al carrito.
- “Destacado” controla la sección destacadas de la home, no la disponibilidad.
- Al crear el producto se abre su edición para cargar fotografías: se pueden elegir hasta 10 por vez (JPEG, PNG, WebP o AVIF, hasta 6 MB cada una). La primera es la portada; “Usar de portada” cambia cuál, y las flechas reordenan el resto.
- Un producto con historial no debe eliminarse: archivarlo.

No publicar datos demostrativos ni descripciones sin aprobación comercial.

## Variantes: talles, largos y colores

Usarlas cuando la misma pieza se vende en opciones que el cliente debe elegir. Si es una pieza única, no hace falta.

1. En el producto, activar **Este producto tiene variantes**. En un producto nuevo se marca antes de guardar y queda en borrador hasta terminar.
2. Agregar características: **Talle de anillo**, **Largo**, **Color de piedra** u otra propia. Escribir los valores separados por coma (`14, 16, 18`) y presionar Enter.
3. En los colores, elegir el tono o una foto como muestra. El nombre siempre se ve en la tienda.
4. Crear las combinaciones: todas, o **Elegir cuáles** si algunas no se fabrican. Las que no se crean no se pueden comprar.
5. Completar la tabla: precio, precio anterior, SKU opcional, stock, estado y fotos. Para cambiar varias a la vez, seleccionarlas (por ejemplo, todas las de una piedra) y aplicar precio, stock o estado.
6. Repartir el stock. El sistema muestra cuántas unidades existentes quedan sin asignar y no deja repartir de más. Las unidades sin asignar no se venden.
7. Revisar **Vista previa del selector en la tienda** y guardar.

Estados de una combinación: **A la venta** se vende mientras haya unidades y si no figura agotada; **A consultar** sólo permite escribir por WhatsApp; desactivada no aparece.

Después del reparto inicial, todo aumento o baja pide un motivo. Quitar una combinación con ventas la archiva y conserva su historial. Desactivar las variantes devuelve las unidades al producto.

## Guía de talles

En `/admin/guia-de-talles`: escribir el sistema que usa la joyería, cargar cada talle con su circunferencia o diámetro (el otro valor se calcula) y marcar **Publicar tabla y calculadora**. No publicarla hasta verificar los valores contra el medidor físico de la joyería. Mientras tanto, la tienda explica cómo medirse e invita a consultar.

## Colecciones y barra de anuncios

Las colecciones se crean en `/admin/colecciones` y se asignan en cada producto; se ven si están activas y tienen productos publicados. La barra superior se configura en `/admin/configuracion`.

## Categorías

Crear/editar en `/admin/categorias`. El slug forma parte de la URL pública y debe ser corto, minúsculo y estable. Desactivar una categoría la retira de la navegación pública. Una categoría con productos no se elimina; primero se debe decidir el destino de esos productos.

## Inventario

Todo cambio se hace en `/admin/inventario` mediante “Nuevo ajuste”:

- cantidad positiva para ingreso;
- cantidad negativa para corrección/salida manual;
- motivo concreto y auditable.

En productos con variantes, elegir la combinación exacta.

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
