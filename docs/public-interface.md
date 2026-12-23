# Interfaz pública — Siete Anillos

| Ruta | Contenido |
|---|---|
| `/` | hero, categorías, destacados, sección editorial, nuevos ingresos, colecciones publicadas e información |
| `/catalogo` | filtros por categoría, talle, piedra, material, precio y disponibilidad; orden por precio o novedad |
| `/categorias/[slug]`, `/colecciones`, `/colecciones/[slug]` | catálogo acotado |
| `/productos/[slug]` | galería, configuración, guías, información y relacionados |
| `/guia-de-talles` | cómo medir; tabla y calculadora si están publicadas |
| `/carrito` | líneas por variante, datos de contacto y continuación por WhatsApp |
| `/contacto`, `/envios` | datos confirmados por la marca |

- La barra de anuncios, las colecciones y la tabla de talles no aparecen hasta que el panel las publica.
- Un color o talle que no existe con el resto de la selección se ve atenuado. Al elegirlo se conserva lo compatible y se pide lo que falte.
- El precio y la disponibilidad se actualizan sin recargar, pero el servidor vuelve a calcular todo al crear la solicitud.
- El carrito vive en `localStorage` (`siete-anillos-cart-v2`). Una línea sin variante de un producto que ahora las tiene pide elegir de nuevo y bloquea el envío.
- Las direcciones inexistentes responden 404 real.
- Los productos sin fotografía muestran un dibujo de la categoría, nunca una foto ajena.
