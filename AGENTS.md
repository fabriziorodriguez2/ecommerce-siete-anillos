# AGENTS.md — Siete Anillos

## Alcance

Estas instrucciones aplican a todo el repositorio. Antes de implementar, leer:

1. `docs/product-requirements.md`
2. `docs/architecture.md`
3. `docs/database-design.md`
4. `docs/design-direction.md`
5. `docs/implementation-roadmap.md`
6. `siete-anillos/brief.md` y sus referencias visuales cuando la tarea afecte producto/diseño.

Ante contradicción, prevalece el brief y luego los requisitos de producto. No ampliar el MVP sin decisión explícita del responsable del producto.

## Límites del producto

- El MVP no procesa pagos, no crea cuentas de compradores y no automatiza WhatsApp.
- Abrir `wa.me` no demuestra que se envió un mensaje ni que ocurrió una venta.
- El carrito no reserva inventario.
- Sólo una confirmación administrativa cambia una solicitud a `CONFIRMED` y descuenta stock.
- Las variantes de producto, las colecciones y la guía de talles forman parte del alcance por decisión del responsable (diciembre de 2026).
- No agregar cupones, envíos calculados, reseñas, favoritos, analítica avanzada, roles múltiples u otras funciones fuera del brief.
- No usar lenguaje de “compra confirmada” antes de la confirmación del administrador.

## Arquitectura obligatoria

- Mantener una sola aplicación Next.js App Router full-stack; no crear backend separado ni microservicios.
- Usar TypeScript estricto. Evitar `any`; validar `unknown` en los bordes.
- Componentes de servidor por defecto. Añadir `"use client"` sólo al límite interactivo mínimo.
- UI no importa Prisma ni SDKs externos. Casos de uso viven en módulos de aplicación; reglas puras en dominio; Prisma en datos; Cloudinary/WhatsApp en adaptadores.
- No importar carpetas internas de otro módulo; consumir su API pública.
- Server Actions: autenticar, autorizar, validar, ejecutar caso de uso y revalidar. No incluir reglas de negocio extensas en la acción.
- No introducir dependencias, abstracciones genéricas o patrones nuevos sin necesidad concreta y documentada.

## Datos, dinero e inventario

- Usar PostgreSQL + Prisma y migraciones versionadas; no editar producción manualmente.
- Dinero se persiste en unidades menores mediante PostgreSQL `bigint` / Prisma `BigInt`. Entrada y salida como string/BigInt. Nunca sumar o persistir moneda con `number`/float.
- Totales y snapshots se calculan en servidor; jamás confiar en precio, estado o stock enviados por cliente.
- Stock es entero no negativo y sólo cambia dentro del servicio de inventario, acompañado por `inventory_movements` en la misma transacción.
- Confirmación/cancelación de orden debe ser atómica, idempotente y segura bajo concurrencia. Conservar transición condicional, aislamiento `Serializable`, decremento condicionado y clave única.
- Con variantes, el stock vendible vive sólo en `product_variants.stock_on_hand`; `products.stock_on_hand` pasa a ser "unidades sin asignar" y nunca se vende. No sumar ambos como disponibles.
- No exponer stock exacto en la tienda: sólo disponible, agotado o a consultar.
- No publicar equivalencias de talles sin confirmación de la joyería ni medir en pantalla sin calibrar.
- Una confirmación con un ítem sin stock revierte todos los cambios.
- Repetir confirmación o cancelación no vuelve a descontar/reponer.
- No eliminar historial de órdenes, ítems, eventos ni movimientos. Archivar/desactivar catálogo referenciado.
- Constraints de DB complementan Zod; no confiar sólo en validación de UI.

## Autenticación y seguridad

- Toda lectura/mutación administrativa verifica `requireAdmin()` en servidor; middleware sólo mejora navegación.
- Contraseñas Argon2id; sesión JWT firmada/cifrada en cookie segura; errores de login genéricos; throttling persistente. `requireAdmin()` revalida cuenta activa y revocación contra DB.
- No crear registro público de administradores.
- Secretos únicamente en variables validadas; nunca commit, log, fixture o respuesta al cliente.
- Cargas Cloudinary firmadas en servidor, con allowlist de formato/tamaño. Guardar y validar metadata, no aceptar URLs arbitrarias.
- Validar toda entrada con Zod y autorización por caso de uso. No renderizar HTML de descripciones.
- Evitar PII innecesaria; por decisión del flujo de pedidos sólo se guardan nombre y teléfono. No agregar email, dirección, documento, pagos ni cuenta de comprador sin una nueva decisión explícita.

## UI y contenido

- Respetar `docs/design-direction.md`: marfil/blanco/negro/champagne, fotografía protagonista, tipografía accesible y responsive mobile-first.
- No copiar el violeta ni la barra lateral pública de Shop.
- Centralizar tokens semánticos; no dispersar valores visuales ni modificar primitivas shadcn/ui sin mantener accesibilidad.
- Todo componente contempla loading, vacío, error, disabled y foco. Target táctil mínimo 44 px.
- Usar `next/image` con transformaciones Cloudinary, dimensiones y `alt` adecuado.
- No inventar textos comerciales, políticas, materiales ni condiciones de envío. Marcar contenido pendiente de aprobación.

## Calidad y pruebas

- Antes de finalizar un cambio ejecutar, según alcance: lint, typecheck, tests y build.
- Reglas de dominio: unitarias. Repositorios/transacciones/constraints: integración con PostgreSQL real. Flujos críticos: Playwright.
- No mockear la base para afirmar idempotencia, rollback o concurrencia.
- Cada bug corregido debe sumar una prueba de regresión cuando sea razonable.
- Mantener tests deterministas; no usar servicios Cloudinary/WhatsApp reales salvo smoke test explícito de staging.
- Revisar accesibilidad por teclado y tamaños móvil/escritorio en cambios de UI.

## Migraciones y operación

- Preferir migraciones compatibles expand/contract; no borrar columnas/tablas con datos sin backup, plan y aprobación.
- Migraciones corren como release step en Railway, no en requests.
- Logs estructurados, sin secretos ni contenido completo de WhatsApp. Operaciones críticas incluyen correlación y resultado.
- Revalidar tags/rutas afectadas después de mutaciones; admin, auth y órdenes nunca usan cache pública.
- Documentar nuevas variables, comandos y decisiones arquitectónicas en el mismo cambio.

## Forma de trabajo

- Inspeccionar cambios existentes y no sobrescribir trabajo ajeno.
- Mantener cada cambio enfocado en una fase/caso de uso y evitar refactors no relacionados.
- Si una petición contradice una invariante de inventario, seguridad o alcance, detener la implementación y explicitar el conflicto.
- Si aparece una decisión de negocio ausente, dejarla visible y solicitar definición; no asumir una funcionalidad nueva.
- En el cierre informar archivos cambiados, validaciones ejecutadas, riesgos pendientes y cualquier migración/variable requerida.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
