# Entrega y handover

## Artefactos entregados

- Aplicación Next.js full-stack con panel, catálogo, carrito y flujo manual de pedidos.
- PostgreSQL/Prisma con cuatro migraciones versionadas.
- Integración Cloudinary server-side y entrega optimizada.
- `.railway/railway.ts` (Infrastructure as Code de Railway), healthcheck dependiente de DB, logs JSON y comandos operativos.
- Runbooks de despliegue, operaciones y uso administrativo.

## Estado comprobado localmente

En la preparación previa se verificaron generación Prisma, TypeScript y build de producción contra PostgreSQL local. La validación externa de Railway, DNS, HTTPS, Cloudinary y backups no puede realizarse sin accesos/configuración del cliente y no se declara completada.

## Datos y accesos requeridos

Para completar el go-live hacen falta exactamente:

1. Acceso de colaborador al proyecto Railway o que el propietario ejecute la checklist compartiendo evidencias sin secretos.
2. Repositorio Git remoto y rama de producción elegida.
3. Plan/región de Railway y nombre de los environments (staging/production).
4. Dominio final y acceso DNS para crear los registros `CNAME`/`TXT` indicados por Railway.
5. Cuenta Cloudinary/product environment: cloud name, API key y API secret cargados directamente en Railway; no enviarlos por chat ni commit.
6. Correo/nombre del administrador inicial y una contraseña única entregada mediante gestor seguro.
7. Número de WhatsApp internacional y texto introductorio aprobados.
8. Política comercial aprobada: contenido, materiales, precios, envíos, contacto y textos legales.
9. Decisión de RPO/RTO, plan de backups/PITR y responsables de incidentes.
10. Canal de alertas y personas que recibirán notificaciones.

## Riesgos pendientes antes de producción

- No se verificó backup ni restore real; es bloqueante para aceptar el riesgo de datos.
- No se probó Cloudinary con credenciales reales ni el ciclo completo en staging.
- No se verificó dominio/SSL/SEO desde una URL pública final.
- No existe autoservicio de cambio o recuperación de contraseña administrativa; requiere procedimiento técnico.
- No hay observabilidad de aplicación/APM ni SLA definido; Railway cubre infraestructura y logs básicos.
- La política de retención de nombre/teléfono de solicitudes está pendiente de aprobación.
- Textos y assets demostrativos deben reemplazarse o archivarse antes de indexar.
- La CSP actual aporta `object-src`, `base-uri`, `frame-ancestors` y `form-action`, pero no aplica todavía nonces/`script-src` estricto; endurecer y probar en staging si el modelo de riesgo lo exige.
- No se ejecutó Lighthouse sobre imágenes y tráfico reales; medir desde el dominio final en mobile.
- Los cuatro PNG demostrativos locales pesan aproximadamente 2–3 MB cada uno. `next/image` los transforma para la UI, pero el asset Open Graph aún puede transferir el original; reemplazarlo por un recurso social aprobado y optimizado antes de difusión.

## Criterios de aceptación de entrega

- Cliente y proveedor tienen cuentas nominadas con mínimo privilegio y recuperación configurada.
- Deploy reproduce exactamente `.railway/railway.ts` y migraciones versionadas.
- Backup visible y restore ensayado con evidencia, fecha y responsable.
- Healthcheck, alertas y runbooks fueron probados por quien operará el sistema.
- Admin inicial puede acceder; variables temporales fueron eliminadas.
- El cliente valida catálogo, pedido, WhatsApp, inventario y cancelación en staging.
- El dominio final sirve HTTPS válido y SEO técnico apunta al mismo canonical.
- Cloudinary prueba upload, entrega responsive y eliminación sin usar assets reales irreemplazables.
- Se entregan credenciales únicamente por un canal seguro y se registra quién conserva cada acceso.

## Checklist final de entrega al cliente

- [ ] Dueño del proyecto Railway transferido o confirmado.
- [ ] Dueño de PostgreSQL/Cloudinary/DNS confirmado.
- [ ] Accesos nominados y 2FA activado donde esté disponible.
- [ ] Variables y secretos documentados por nombre, no por valor.
- [ ] Evidencia de deploy, migraciones, health y smoke test archivada.
- [ ] Evidencia de backup y restore archivada.
- [ ] Manual administrativo revisado con la persona usuaria.
- [ ] Procedimiento de incidentes y contactos aceptado.
- [ ] Contenido demostrativo retirado y datos comerciales aprobados.
- [ ] Riesgos pendientes aceptados o convertidos en tareas con responsable/fecha.
