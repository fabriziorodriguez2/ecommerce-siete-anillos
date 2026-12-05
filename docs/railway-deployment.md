# Despliegue en Railway

## Estado de preparación

El repositorio queda listo para un servicio web Next.js y un servicio PostgreSQL dentro del mismo proyecto y environment de Railway. `railway.json` declara builder, build, pre-deploy, start, healthcheck y política de reinicio. Esto no demuestra que el proyecto Railway, el dominio, Cloudinary o los backups estén configurados: requieren acceso externo y se verifican con la checklist final.

Fuentes: [config as code](https://docs.railway.com/reference/config-as-code), [pre-deploy](https://docs.railway.com/deployments/pre-deploy-command), [healthchecks](https://docs.railway.com/deployments/healthchecks), [PostgreSQL](https://docs.railway.com/databases/postgresql), [Railpack Node](https://railpack.com/languages/node), [dominios](https://docs.railway.com/networking/domains/working-with-domains).

> Railway marca `railway.json` (config as code) como deprecado a favor de Infrastructure as Code; los archivos existentes siguen funcionando para servicios legacy hasta 2027-01-01. Antes de esa fecha, migrar la misma configuración.

## Topología

- **Servicio web**: este repositorio, root directory = raíz del proyecto. Sin volumen.
- **PostgreSQL**: servicio oficial de Railway en el mismo environment, con volumen persistente y acceso sólo por red privada.
- **Cloudinary**: almacenamiento externo de fotografías. El filesystem del contenedor es efímero; ninguna imagen de usuario se guarda en disco, por eso un redeploy no pierde fotos.

## Qué ejecuta Railway

| Fase | Comando | Qué hace |
|---|---|---|
| Build | `npm run build` | `npm ci` dispara `postinstall` → `prisma generate`; luego `next build`. Node 24 (fijado por `engines.node`). |
| Pre-deploy | `npm run release` | `prisma migrate deploy` (sólo migraciones versionadas) y luego `admin:bootstrap --if-configured`. Si algo falla, el release no se activa. |
| Start | `npm run start` | `next start`, que escucha en el `PORT` inyectado por Railway. |
| Healthcheck | `GET /api/health` | Consulta PostgreSQL. `200` si responde, `503` si no. |

`prisma` y `tsx` están en `dependencies` (no en `devDependencies`) porque el pre-deploy los necesita en el contenedor final aunque se active el pruning de dependencias de desarrollo (`RAILPACK_PRUNE_DEPS`).

El paso de bootstrap del pre-deploy es inocuo en despliegues normales: si no están las tres variables `BOOTSTRAP_ADMIN_*` termina sin hacer nada, y si ya existe cualquier administrador tampoco hace nada. Nunca reemplaza ni reinicia credenciales. Ver [admin-setup.md](admin-setup.md).

No se ejecuta seed en producción ni `prisma db push` en ningún momento.

## Variables del servicio web

| Variable | Obligatoria | Valor |
|---|---:|---|
| `DATABASE_URL` | Sí | Referencia `${{Postgres.DATABASE_URL}}` (URL privada). No copiar el valor literal. |
| `AUTH_SECRET` | Sí | Aleatoria, ≥ 32 caracteres. Generar con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Rotarla cierra todas las sesiones. |
| `SITE_URL` | Sí | URL HTTPS canónica sin barra final. Al inicio, el dominio `*.up.railway.app`; luego el definitivo. |
| `CLOUDINARY_CLOUD_NAME` | Sí para fotos | Del dashboard de Cloudinary. |
| `CLOUDINARY_API_KEY` | Sí para fotos | Del dashboard de Cloudinary. |
| `CLOUDINARY_API_SECRET` | Sí para fotos | Del dashboard de Cloudinary. Nunca como `NEXT_PUBLIC_*`. |
| `BOOTSTRAP_ADMIN_EMAIL` / `_NAME` / `_PASSWORD` | Sólo una vez | Temporales para crear el primer administrador. Eliminarlas tras el primer login. |

No configurar `PORT` (lo inyecta Railway) ni `NODE_ENV` (lo fija `next build`/`next start`). No cargar `SEED_ADMIN_*` ni `TEST_DATABASE_URL` en Railway.

Sin las variables de Cloudinary la tienda y el panel funcionan, pero la subida de fotos responde "Cloudinary no está configurado en este entorno".

## Alta del proyecto, paso a paso

1. Crear proyecto en Railway → **New → Database → PostgreSQL**. Confirmar que tiene volumen.
2. **New → GitHub Repo** con este repositorio. Railway lee `railway.json`; no escribir otros comandos en el dashboard.
3. En el servicio web → **Variables**: cargar `DATABASE_URL` como referencia, `AUTH_SECRET`, `CLOUDINARY_*` y, temporalmente, `BOOTSTRAP_ADMIN_*`.
4. **Settings → Networking → Generate Domain**. Copiar la URL a `SITE_URL`.
5. **Settings → Deploy → Pre-deploy timeout**: 300 s.
6. Desplegar. En los logs del pre-deploy deben aparecer las migraciones aplicadas y `admin_bootstrap_completed`. El healthcheck debe pasar.
7. Ingresar en `https://<dominio>/admin/login` con la cuenta creada.
8. Eliminar las tres variables `BOOTSTRAP_ADMIN_*`. Railway redeploya; en los logs aparecerá `admin_bootstrap_skipped` con `not_configured`.
9. Cargar categorías, productos y fotos (ver [admin-guide.md](admin-guide.md)).

## Migraciones

- Desarrollo: `npm run db:migrate -- --name descripcion`.
- Producción: exclusivamente `npm run release` en pre-deploy.
- Prohibidos en producción: `prisma migrate reset`, `prisma db push`, seed, SQL manual no versionado.
- Antes de una migración destructiva: backup verificado, ensayo de restauración, plan expand/contract y aprobación.
- Ante una falla, preferir fix-forward compatible.

## Persistencia

- Productos, precios, stock, categorías, administradores y metadata de imágenes viven en PostgreSQL (volumen de Railway). Reiniciar o redeployar el servicio web no los afecta.
- Las fotos viven en Cloudinary (`siete-anillos/products/<productId>/...`). PostgreSQL guarda `public_id`, URL segura, dimensiones y formato.
- Imágenes huérfanas: si falla el guardado en base después de subir, se elimina el archivo en Cloudinary; al borrar una foto o un producto sin historial, también. Las fallas de limpieza quedan en logs (`cloudinary_image_cleanup_failed`, `cloudinary_product_cleanup_failed`).
- Los cambios del panel se ven en la tienda sin redeploy: las páginas públicas se renderizan por request y las acciones revalidan rutas.

## Logs

Logs JSON de una línea por evento (`timestamp`, `level`, `event`). Eventos útiles: `product_created`, `product_image_upload_failed`, `inventory_adjustment_completed`, `healthcheck_failed`, `admin_bootstrap_*`. No se registran contraseñas, tokens, ni contenido de mensajes.

## Dominio y HTTPS

1. **Networking → Custom Domain**; crear los registros `CNAME` y `TXT` que indica Railway.
2. Para dominio raíz, usar un DNS con ALIAS/CNAME flattening.
3. Esperar el certificado (Let's Encrypt automático).
4. Actualizar `SITE_URL` al dominio definitivo (redeploya).
5. Verificar `/robots.txt`, `/sitemap.xml` y canonical.

## Seguridad en producción

- Cookie de sesión `__Secure-…`, `HttpOnly`, `Secure`, `SameSite=Lax`, cifrada con `AUTH_SECRET`, 8 h de vida.
- Server Actions de Next verifican el `Origin` (protección CSRF); todas las mutaciones admin llaman `requireAdmin()` en servidor, que revalida cuenta activa y cambio de contraseña en base.
- Login con mensaje genérico, Argon2id y bloqueo persistente: 5 intentos fallidos por IP o cuenta en 15 min.
- Cabeceras CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`.
- `/admin` con `noindex` y bloqueado en `robots.txt`.

## Checklist de puesta en producción

- [ ] PostgreSQL con volumen, sólo red privada, backup programado y backup manual previo al lanzamiento.
- [ ] Variables obligatorias cargadas sin placeholders; `AUTH_SECRET` guardado en un gestor de secretos.
- [ ] Pre-deploy exitoso: migraciones aplicadas.
- [ ] `/api/health` devuelve `200`.
- [ ] Administrador creado y variables `BOOTSTRAP_ADMIN_*` eliminadas.
- [ ] `npm run cloudinary:check` exitoso (desde una máquina con las credenciales) y ciclo subir/portada/eliminar foto probado.
- [ ] Productos demostrativos ausentes; textos comerciales aprobados.
- [ ] WhatsApp configurado en `/admin/configuracion`.
- [ ] Dominio verificado y `SITE_URL` definitivo.
- [ ] Prueba en móvil y escritorio, incluyendo un pedido de prueba sin cobro.
