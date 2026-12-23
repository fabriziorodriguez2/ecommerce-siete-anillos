# Interfaz administrativa

## Alcance implementado

La interfaz administrativa de Siete Anillos está disponible bajo `/admin`. PostgreSQL, Prisma y la autenticación administrativa se incorporaron en la etapa de persistencia; la tienda pública y Cloudinary continúan desacoplados.

Rutas incluidas:

- `/admin`: resumen de actividad, alertas de inventario y pedidos recientes.
- `/admin/productos`: búsqueda, filtros, tabla en escritorio y tarjetas en celular.
- `/admin/productos/nuevo`: alta persistente; después del primer guardado permite gestionar fotografías en Cloudinary.
- `/admin/productos/[id]`: edición persistente de producto.
- `/admin/categorias`: listado, creación y edición persistente de categorías.
- `/admin/colecciones`: colecciones publicables.
- `/admin/guia-de-talles`: sistema, equivalencias y publicación.
- `/admin/inventario`: existencias, alertas, ajustes transaccionales e historial de movimientos.
- `/admin/pedidos`: resumen, búsqueda y filtros por estado.
- `/admin/pedidos/[id]`: detalle, línea de tiempo y transiciones persistentes de estado.
- `/admin/configuracion`: configuración persistente de WhatsApp.

## Organización técnica

- `src/app/admin`: rutas, layouts y composición de cada pantalla.
- `src/components/admin`: shell, encabezados, tablas, badges, diálogos, filtros y formularios.
- `src/modules/admin/types.ts`: contratos tipados del dominio administrativo.
- `src/modules/admin/format.ts`: presentación de importes, fechas y etiquetas.
- `src/modules/persistence`: consultas, validaciones, Server Actions y servicios transaccionales.
- `src/modules/auth`: sesión, login, throttling y autorización server-side.
- `prisma/schema.prisma`: contrato relacional y relaciones.

Los componentes interactivos mantienen estado efímero de interfaz —por ejemplo, búsqueda y filtros—. Las lecturas y mutaciones pasan por módulos de servidor autorizados; la presentación no importa Prisma.

## Decisiones de experiencia

- Navegación lateral persistente en escritorio y menú compacto en celular.
- Encabezado contextual con identificación de la sesión administrativa.
- Tablas amplias y desplazables cuando aportan densidad; tarjetas táctiles para las operaciones principales en celular.
- Formularios agrupados por tarea, con ayudas en lenguaje cotidiano y campos de tamaño cómodo.
- Diálogos de acción para mutaciones persistentes, con confirmación explícita en operaciones sensibles.
- Estados de pedido diferenciados visualmente. “Contacto iniciado” no se considera venta ni confirmación.
- La confirmación de pedido y el descuento de inventario forman una operación única, transaccional e idempotente.
- Importes presentados en UYU a partir de minor units enteras, sin aritmética de punto flotante.

## Accesibilidad y responsive

- Navegación y controles operables por teclado.
- Etiquetas explícitas en formularios y nombres accesibles para acciones con iconos.
- Estados comunicados con texto además de color.
- Regiones de notificación con `role="status"`.
- Foco visible y contraste coherente con el Design System.
- Verificación manual automatizada a 390 px y escritorio, sin desborde horizontal del documento.

## Formulario de producto

Ocho secciones: información, fotografías, categoría y colección, precios, características y variantes, inventario, consultas, y visibilidad. El editor de variantes sólo aparece al activarlo. La vista previa usa el mismo selector y las mismas reglas que la tienda.

La carga, el orden y la eliminación de fotografías usan la integración firmada con Cloudinary y metadata persistida.
