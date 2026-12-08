# Despliegue en Railway

## Estado de preparación

El repositorio queda preparado para un servicio web Next.js y un servicio PostgreSQL dentro del mismo proyecto y entorno de Railway. `railway.json` declara build, migración previa, start, healthcheck y política de reinicio. Esta preparación no demuestra que un proyecto Railway, un dominio, credenciales Cloudinary o backups estén configurados: requieren acceso externo y se verifican con la checklist de este documento.

Fuentes operativas: [configuración como código](https://docs.railway.com/config-as-code/reference), [pre-deploy commands](https://docs.railway.com/deployments/pre-deploy-command), [healthchecks](https://docs.railway.com/deployments/healthchecks), [PostgreSQL](https://docs.railway.com/databases/postgresql) y [dominios](https://docs.railway.com/networking/domains/working-with-domains).

## Topología

- Un servicio web conectado al repositorio, con la raíz del proyecto como root directory.
- Un servicio PostgreSQL Railway en el mismo environment, privado por defecto.
- Cloudinary como servicio externo; las claves sólo viven en variables privadas del servicio web.
- Un único dominio canónico HTTPS definido también en `SITE_URL`.

No montar un volumen en el servicio web: el filesystem del contenedor es efímero y las imágenes se persisten en Cloudinary. No exponer PostgreSQL por TCP salvo una tarea operativa puntual y controlada.

## Configuración declarada

`railway.json` ejecuta:

1. `npm run build` durante build.
2. `npm run db:deploy` en pre-deploy. Sólo aplica migraciones versionadas; un fallo impide activar el release.
3. `npm run start`, que respeta el `PORT` inyectado por Railway.
4. `GET /api/health` hasta recibir `2xx`. El endpoint consulta PostgreSQL y devuelve `503` si no está disponible.

El pre-deploy corre en un contenedor separado, con variables y red privada, y no debe usarse para seed ni para escribir archivos. Configurar en Railway un timeout de pre-deploy de 300 segundos o un valor basado en mediciones reales.

## Variables del servicio web

| Variable | Obligatoria | Procedencia y tratamiento |
|---|---:|---|
| `DATABASE_URL` | Sí | Referencia a la URL privada del servicio PostgreSQL. No copiarla al repositorio. |
| `AUTH_SECRET` | Sí | Aleatoria, mínimo 32 caracteres; guardar en un gestor de secretos. Rotarla invalida todas las sesiones. |
| `SITE_URL` | Sí | URL canónica HTTPS, sin barra final, por ejemplo `https://tienda.example`. |
| `CLOUDINARY_CLOUD_NAME` | Sí para uploads | Product environment de Cloudinary. Privada en Railway. |
| `CLOUDINARY_API_KEY` | Sí para uploads | API key de Cloudinary. Privada en Railway. |
| `CLOUDINARY_API_SECRET` | Sí para uploads | Secreto de Cloudinary. Nunca exponer como `NEXT_PUBLIC_*`. |

Railway inyecta `PORT`; no configurarlo manualmente. `NODE_ENV=production` se establece por el proceso de build/start. Las variables `SEED_ADMIN_*`, `BOOTSTRAP_ADMIN_*` y `TEST_DATABASE_URL` no deben quedar persistentes durante la operación normal.

## Alta del proyecto

1. Crear un proyecto y environment de producción en Railway.
2. Agregar PostgreSQL desde el catálogo oficial y confirmar que tiene volumen persistente.
3. Agregar el repositorio como servicio web. Railway/Railpack detecta Node.js; no se requiere Dockerfile.
4. Vincular `DATABASE_URL` mediante una referencia de variable al servicio PostgreSQL, y cargar los demás secretos.
5. Revisar que Railway haya leído `railway.json`; no duplicar comandos distintos en el dashboard.
6. Desplegar. Confirmar en logs que las cuatro migraciones terminan y `/api/health` responde `200`.
7. Generar primero un dominio `*.up.railway.app` para smoke tests privados. No publicar el dominio final hasta completar datos, contenido y seguridad operativa.

## Migraciones

- Desarrollo: `npm run db:migrate -- --name descripcion`.
- Producción: exclusivamente `npm run db:deploy` por pre-deploy.
- Prohibidos en producción: `prisma migrate reset`, `prisma db push` y edición SQL manual no versionada.
- Antes de una migración destructiva: backup verificado, ensayo de restauración, plan expand/contract y ventana aprobada.
- Prisma no genera down migrations automáticas. Ante una falla, priorizar un fix-forward compatible; restaurar datos sólo mediante el runbook aprobado.

## Cuenta administradora inicial

No ejecutar `npm run db:seed` en producción: crea catálogo inequívocamente demostrativo y reemplaza contraseñas existentes.

Para el alta inicial, definir temporalmente `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` y una contraseña única de al menos 16 caracteres, ejecutar una única vez `npm run admin:bootstrap` dentro del entorno Railway y eliminar inmediatamente esas tres variables. El comando:

- crea una cuenta con Argon2id;
- no imprime la contraseña;
- falla si el correo ya existe y nunca reemplaza credenciales existentes.

Entregar la contraseña por un canal separado del correo de usuario. Después del primer acceso, configurar WhatsApp en `/admin/configuracion`. No existe todavía una pantalla para cambio de contraseña; el procedimiento de rotación debe ser ejecutado por personal técnico y queda como riesgo en `docs/handover.md`.

## Dominio y HTTPS

1. En Public Networking, agregar el dominio elegido.
2. Crear exactamente los registros `CNAME` y `TXT` provistos por Railway; ambos son obligatorios.
3. Para un dominio raíz, usar un proveedor con ALIAS o CNAME flattening.
4. Esperar verificación y certificado válidos; Railway emite y renueva Let's Encrypt automáticamente.
5. Actualizar `SITE_URL` al dominio definitivo y redeployar.
6. Verificar redirección HTTP→HTTPS, certificado, `/robots.txt`, `/sitemap.xml`, canonical y Open Graph.

Si se usa Cloudflare, seguir la configuración vigente de Railway y probar el certificado antes de activar el proxy. No asumir propagación inmediata; puede demorar hasta 72 horas.

## Cloudinary e imágenes

La aplicación realiza uploads firmados desde servidor, limita a una imagen de hasta 6 MB y formatos JPEG/PNG/WebP/AVIF, almacena metadata y genera URLs de entrega con `f_auto,q_auto,c_limit`. `next/image` agrega tamaños responsive. Esto coincide con las recomendaciones de [uploads firmados](https://cloudinary.com/documentation/upload_images) y [optimización de entrega](https://cloudinary.com/documentation/node_image_manipulation).

Validación externa, cuando estén disponibles las credenciales:

```bash
npm run cloudinary:check
```

El comando sólo llama al ping autenticado del Admin API; no crea ni elimina recursos. Después, hacer un smoke test manual con una imagen no sensible desde un producto de staging: subir, visualizar miniatura y detalle, reordenar y eliminar. El ping por sí solo no prueba permisos de upload/destroy ni entrega CDN.

## SEO y rendimiento

- `robots.txt` permite la tienda y bloquea `/admin/`.
- `sitemap.xml` incluye páginas públicas, categorías activas y productos publicados.
- Admin y carrito llevan `noindex`; producto/categoría tienen canonical dinámico.
- `SITE_URL` controla metadata, sitemap y robots: un valor incorrecto afecta indexación.
- Probar producción con PageSpeed/Lighthouse mobile después de cargar imágenes reales. El build local no sustituye una medición desde el dominio final.
- Next limita la calidad optimizada a 75, entrega WebP cuando el navegador lo acepta y conserva derivados al menos 24 horas. Mantener originales de producto razonables; el upload limita dimensiones a 2400×2400 y la entrega solicita anchos acotados.

## Checklist de puesta en producción

- [ ] Propietario y plan de Railway definidos.
- [ ] PostgreSQL agregado y accesible sólo por red privada.
- [ ] Todas las variables obligatorias cargadas sin placeholders.
- [ ] `AUTH_SECRET` único respaldado en gestor de secretos.
- [ ] Build y pre-deploy exitosos; cuatro migraciones aplicadas.
- [ ] `/api/health` devuelve `200` y falla con `503` si PostgreSQL no responde.
- [ ] Backup programado visible y backup manual pre-lanzamiento creado.
- [ ] Restauración ensayada en un entorno no productivo y evidencia registrada.
- [ ] `npm run cloudinary:check` exitoso y ciclo upload/visualización/eliminación probado en staging.
- [ ] Cuenta inicial creada sin seed y variables de bootstrap eliminadas.
- [ ] Número/texto de WhatsApp aprobados y configurados.
- [ ] Catálogo demostrativo ausente o archivado; contenido legal/comercial aprobado.
- [ ] Dominio verificado, HTTPS válido y `SITE_URL` definitivo.
- [ ] `/robots.txt`, `/sitemap.xml`, canonical y Open Graph revisados desde el dominio final.
- [ ] Smoke test mobile/desktop y pedido completo sin cobro real.
- [ ] Monitores, alertas y responsable de guardia definidos.
- [ ] Accesos y handover entregados al cliente por canales seguros.
