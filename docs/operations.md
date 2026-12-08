# Operaciones y continuidad

## Responsabilidades

Definir antes del lanzamiento una persona responsable primaria y una suplente para Railway, PostgreSQL, Cloudinary, DNS y operación del catálogo. Registrar contactos fuera del repositorio. Ningún acceso debe depender de una cuenta personal sin recuperación o segundo responsable.

## Logs

La aplicación emite eventos operativos en JSON a stdout/stderr; Railway los captura en Log Explorer. No se registra el contenido completo de WhatsApp, contraseñas, cookies, secretos ni datos completos del comprador.

Eventos relevantes:

| Evento | Nivel | Acción |
|---|---|---|
| `healthcheck_failed` | error | Revisar PostgreSQL, variables, conexiones y migraciones. |
| `public_order_rate_limit_failed` | error | Revisar disponibilidad de DB; el flujo se bloquea de forma segura. |
| `public_order_request_failed` | error | Correlacionar horario con errores de DB/aplicación sin exponer PII. |
| `cloudinary_image_cleanup_failed` | error | El registro ya no referencia la imagen; revisar/eliminar el asset huérfano en Cloudinary. |
| `admin_bootstrap_completed` | info | Confirmar cuenta y retirar variables temporales. |
| `order_transition_completed` | info | Auditoría técnica de confirmar/cancelar/completar por ID, sin contenido del pedido. |
| `inventory_adjustment_completed` | info | Auditoría técnica del ajuste y saldo resultante. |

Railway captura stdout/stderr y provee CPU, RAM, disco y red, pero no métricas de negocio ni tasa de errores HTTP a nivel aplicación. Referencias: [logs](https://docs.railway.com/observability/logs), [métricas](https://docs.railway.com/observability/metrics) y [dashboard/monitores](https://docs.railway.com/observability).

## Monitoreo mínimo

1. Dashboard de producción con CPU, RAM, red, disco PostgreSQL y logs de error.
2. Monitor externo HTTPS a `GET /api/health` cada 1–5 minutos. Railway usa el healthcheck durante despliegue, pero no lo monitorea continuamente una vez activo.
3. Alertas por deployment fallido, reinicios, RAM alta y volumen próximo al límite.
4. Webhook o correo a un canal atendido. Los webhooks de Railway son best-effort; no deben ser la única fuente de verdad.
5. Revisión semanal de errores Cloudinary, fallos de pedidos y crecimiento de base/volumen.

Umbrales iniciales deben ajustarse con una semana de baseline. No fijar números arbitrarios como SLA sin aprobación del negocio.

## Backups

No hay evidencia en este repositorio de que exista un backup Railway. Un backup se considera configurado sólo cuando el responsable ve la programación y al menos una ejecución exitosa en el tab Backups del servicio PostgreSQL.

Propuesta mínima sujeta a RPO/RTO y plan contratado:

- diario, con la retención disponible en Railway;
- semanal y mensual si el plan/costo lo permite;
- manual antes de migraciones de riesgo y antes del lanzamiento;
- PITR para producción si el impacto de perder hasta 24 horas de pedidos/inventario no es aceptable.

Railway documenta que los backups de volumen pueden programarse diaria, semanal y mensualmente y sólo restaurarse dentro del mismo proyecto/environment. Wipear un volumen también borra sus backups. Ver [Backups](https://docs.railway.com/volumes/backups) y [PITR](https://docs.railway.com/volumes/point-in-time-recovery).

## Ensayo y restauración

La restauración es una operación de incidente y requiere aprobación. Nunca probar sobre producción activa.

1. Declarar hora objetivo, incidente, aprobador y RPO/RTO esperado.
2. Bloquear cambios administrativos y despliegues durante el procedimiento.
3. En Railway Backups, seleccionar por fecha un backup verificado y pulsar Restore.
4. Railway prepara un volumen restaurado y conserva el anterior desmontado. Revisar staged changes antes de desplegar.
5. Preferentemente validar la restauración en un environment no productivo o mediante PITR a un servicio nuevo.
6. Verificar migraciones, conteos de usuarios/productos/órdenes/movimientos y consistencia de stock. No modificar datos para “hacer coincidir” sin investigación.
7. Ejecutar smoke tests: login, catálogo, health, creación de solicitud controlada y lectura admin. No confirmar una orden real durante el ensayo.
8. Sólo con aprobación, cambiar tráfico o aplicar el restore. Conservar el volumen previo hasta cerrar el incidente.
9. Documentar timestamps UTC, pérdida estimada, evidencias y decisión final.

El backup de PostgreSQL no contiene assets Cloudinary. Definir por separado retención/backup de Cloudinary y comprobar que los `cloudinary_public_id` referenciados sigan disponibles.

## Incidentes

### Aplicación no saludable

- Revisar último deploy y evento `healthcheck_failed`.
- Probar conectividad privada y estado de PostgreSQL.
- Confirmar que `DATABASE_URL`, `AUTH_SECRET` y `SITE_URL` existen, sin imprimir valores.
- Si el fallo coincide con una migración, no ejecutar reset; decidir fix-forward o restauración aprobada.

### PostgreSQL sin espacio o degradado

- Pausar publicaciones/ajustes si existe riesgo de escritura parcial.
- Revisar disco, conexiones y consultas en Railway.
- Aumentar volumen mediante el mecanismo soportado; no borrar historial de órdenes o inventario para liberar espacio.

### Cloudinary degradado

- El catálogo existente puede seguir entregándose por CDN; uploads/delete pueden fallar.
- No repetir eliminaciones masivas. Registrar IDs huérfanos y reconciliar al recuperar el servicio.
- Validar credenciales con `npm run cloudinary:check` sin exponerlas.

### Secreto o cuenta comprometida

- Rotar `AUTH_SECRET` para invalidar todas las sesiones si se sospecha compromiso de cookies/cifrado.
- Rotar credenciales Cloudinary y base en sus proveedores y actualizar Railway.
- Desactivar la cuenta afectada en DB mediante procedimiento técnico auditado.
- Preservar logs y documentar alcance; no incluir PII en canales públicos.

## Mantenimiento

Para preparar una base local descartable, definir `TEST_DATABASE_URL` o `E2E_DATABASE_URL` con un nombre terminado en `_test`, ejecutar `npm run test:db:create` y después aplicar `DATABASE_URL=$TEST_DATABASE_URL npm run db:deploy`. El helper sólo crea la base si falta; no borra ni reinicia una existente.

- Mensual: dependencias, vulnerabilidades, errores recurrentes, espacio y costos.
- Antes de cada release: lint, typecheck, unitarias, integración PostgreSQL, E2E crítico y build.
- Trimestral: ensayo de restauración, revisión de accesos, rotación según política y verificación de contactos.
- Después de cambios DNS/Cloudinary/Railway: actualizar `docs/handover.md` y registrar fecha/responsable.
