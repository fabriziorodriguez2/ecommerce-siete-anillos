# Despliegue en Railway

## Estado de preparación

La infraestructura está declarada en `.railway/railway.ts` (Infrastructure as Code de Railway, SDK `railway/iac`). Reemplaza al antiguo `railway.json`: según la documentación de Railway, los servicios nuevos no pueden usar Config as Code y los existentes dejan de leerlo el 2027-01-01.

Esto no demuestra que el proyecto Railway, el dominio, Cloudinary o los backups estén configurados: requieren acceso externo y se verifican con la checklist final.

Fuentes: [Infrastructure as Code](https://docs.railway.com/infrastructure-as-code), [referencia IaC](https://docs.railway.com/infrastructure-as-code/reference), [CLI config](https://docs.railway.com/cli/config), [pre-deploy](https://docs.railway.com/deployments/pre-deploy-command), [Railpack Node](https://railpack.com/languages/node).

## Qué declara `.railway/railway.ts`

| Recurso | Configuración |
|---|---|
| `postgres` | PostgreSQL oficial de Railway (`postgres-ssl:18`) con su volumen de datos. |
| `web` | Fuente GitHub `fabriziorodriguez2/ecommerce-siete-anillos`, rama `main`. |
| Build | Railpack, `npm run build`. Node 24 por `engines.node`. `npm ci` dispara `postinstall` → `prisma generate`. |
| Pre-deploy | `npm run release` (timeout 300 s): `prisma migrate deploy` y luego `admin:bootstrap --if-configured`. Si falla, el release no se activa. |
| Start | `npm run start` (`next start`, escucha en el `PORT` que inyecta Railway). |
| Healthcheck | `GET /api/health`, timeout 120 s. Devuelve `200` si PostgreSQL responde y `503` si no. |
| Reinicio | `ON_FAILURE`, hasta 10 reintentos. |
| Variables | `DATABASE_URL` como referencia al servicio `postgres`. `AUTH_SECRET`, `SITE_URL` y `CLOUDINARY_*` con `preserve()`: se cargan en el dashboard y el archivo nunca contiene su valor. |

No se declaran a propósito:

- `BOOTSTRAP_ADMIN_*`: son temporales (ver [admin-setup.md](admin-setup.md)).
- `PORT` y `NODE_ENV`: los fija Railway / Next.
- El dominio `*.up.railway.app`: IaC no puede declarar dominios generados por Railway; se crea en el dashboard.

`prisma` y `tsx` están en `dependencies` porque el pre-deploy los necesita aunque se active el pruning de dependencias de desarrollo (`RAILPACK_PRUNE_DEPS`). El SDK `railway` es devDependency: sólo lo usan la CLI, el typecheck y el lint.

### Advertencias del mecanismo IaC

- Railway **no lee** `.railway/` al desplegar. Los cambios de infraestructura se aplican con la CLI (`railway config apply`) o con la GitHub Action `railwayapp/config`.
- En modo de archivo único, **omitir un recurso o una variable en el archivo significa eliminarlo** al aplicar. Por eso las variables sensibles usan `preserve()`. Las `BOOTSTRAP_ADMIN_*` se eliminarían en un `apply` posterior, que es lo deseado.
- Correr siempre `railway config plan` antes de `apply` y leer el diff. `plan` sólo lee el estado.
- La documentación no aclara si `preserve()` crea una variable vacía cuando todavía no tiene valor. El primer `plan` lo muestra.

## Variables del servicio `web`

| Variable | Obligatoria | Valor |
|---|---:|---|
| `DATABASE_URL` | Sí | La define el archivo: referencia a `postgres.DATABASE_URL` (URL privada). No cargarla a mano. |
| `AUTH_SECRET` | Sí | Aleatoria, ≥ 32 caracteres. Generar con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Rotarla cierra todas las sesiones. |
| `SITE_URL` | Sí | URL HTTPS canónica sin barra final. Primero el dominio `*.up.railway.app`, después el definitivo. |
| `CLOUDINARY_CLOUD_NAME` | Sí para fotos | Del dashboard de Cloudinary. |
| `CLOUDINARY_API_KEY` | Sí para fotos | Del dashboard de Cloudinary. |
| `CLOUDINARY_API_SECRET` | Sí para fotos | Del dashboard de Cloudinary. Nunca como `NEXT_PUBLIC_*`. |
| `BOOTSTRAP_ADMIN_EMAIL` / `_NAME` / `_PASSWORD` | Sólo una vez | Temporales para crear el primer administrador. Eliminarlas tras el primer login. |

Cargar los valores sensibles desde el dashboard (Variables → Raw editor o New variable), no con `railway variables --set` en la terminal, para que no queden en el historial del shell. No cargar `SEED_ADMIN_*`, `TEST_DATABASE_URL` ni `E2E_*`.

Sin las variables de Cloudinary la tienda y el panel funcionan, pero subir fotos responde "Cloudinary no está configurado en este entorno". Los valores de ejemplo de `.env.example` (`replace-with-…`) cuentan como no configurados.

## Alta del proyecto

### Opción A — Infrastructure as Code (recomendada)

Requisitos: Railway CLI 5.42.1 o más nueva (`npm install -g @railway/cli`) y que la GitHub App de Railway tenga acceso al repositorio.

1. `railway login`.
2. Crear un proyecto vacío: en el dashboard **New Project → Empty Project**, o con `railway init`.
3. En la raíz del repo: `railway link` y elegir ese proyecto y el environment `production`.
4. `railway config plan`. Deben crearse `postgres` y `web` con la configuración de la tabla anterior y ninguna eliminación.
5. `railway config apply` y confirmar. Railway puede iniciar un primer deploy de `web` que falle el healthcheck porque todavía faltan variables. Es esperable: no hay datos en riesgo.
6. Dashboard → servicio `web` → **Settings → Networking → Generate Domain**. Copiar la URL.
7. Dashboard → `web` → **Variables**: cargar `AUTH_SECRET`, `SITE_URL` (la URL del paso 6, con `https://`), `CLOUDINARY_*` y, temporalmente, `BOOTSTRAP_ADMIN_*`.
8. **Deploy** (o Redeploy). En los logs del pre-deploy deben aparecer las migraciones aplicadas y `admin_bootstrap_completed`, y el healthcheck debe pasar.
9. Ingresar en `https://<dominio>/admin/login`.
10. Eliminar las tres `BOOTSTRAP_ADMIN_*` desde el dashboard. El redeploy mostrará `admin_bootstrap_skipped` con `not_configured`.

### Opción B — Configuración equivalente desde el dashboard

Si no se usa la CLI, crear manualmente lo mismo que declara el archivo:

1. **New → Database → PostgreSQL**. Confirmar que tiene volumen.
2. **New → GitHub Repo** con este repositorio, rama `main`. Llamar al servicio `web`.
3. `web` → **Settings**:
   - Builder: Railpack. Build command: `npm run build`.
   - Start command: `npm run start`.
   - Pre-deploy command: `npm run release`. Timeout del pre-deploy: 300 s.
   - Healthcheck path: `/api/health`. Timeout: 120 s.
   - Restart policy: On failure, 10 reintentos.
4. `web` → **Variables**: `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`, más las variables de la tabla. Ajustar el nombre del servicio en la referencia si se llama distinto de `Postgres`.
5. Seguir desde el paso 6 de la opción A.

No mezclar ambas opciones en el mismo proyecto. Si después se adopta IaC, `railway config pull` importa la configuración existente y conviene compararla con `.railway/railway.ts` antes del primer `apply`.

## Migraciones

- Desarrollo: `npm run db:migrate -- --name descripcion`.
- Producción: exclusivamente `npm run release` en el pre-deploy.
- Prohibidos en producción: `prisma migrate reset`, `prisma db push`, seed y SQL manual no versionado.
- Antes de una migración destructiva: backup verificado, ensayo de restauración, plan expand/contract y aprobación.
- Ante una falla, preferir un fix-forward compatible.

## Persistencia

- Productos, precios, stock, categorías, administradores y metadata de imágenes viven en PostgreSQL, en el volumen de Railway. Reiniciar o redeployar `web` no los afecta.
- Las fotos viven en Cloudinary (`siete-anillos/products/<productId>/…`). PostgreSQL guarda `public_id`, URL segura, dimensiones y formato. El contenedor no guarda archivos de usuario.
- Imágenes huérfanas: si falla el guardado en base después de subir, se elimina el archivo en Cloudinary; lo mismo al borrar una foto o un producto sin historial. Las fallas de limpieza quedan en logs (`cloudinary_image_cleanup_failed`, `cloudinary_product_cleanup_failed`).
- Los cambios del panel se ven en la tienda sin redeploy: las páginas públicas se renderizan por request y las acciones revalidan rutas.

## Cloudinary

```bash
npm run cloudinary:check            # ping autenticado; no crea ni borra nada
npm run cloudinary:check -- --upload # además sube y elimina una imagen de 1×1 en siete-anillos/healthcheck
```

Toma las credenciales de `.env` o de las variables del entorno, nunca las imprime y devuelve código distinto de 0 si falla. Los errores informan el paso (`ping_failed`, `upload_failed`, `destroy_failed`) y el código HTTP; un `401` indica credenciales inválidas. La prueba completa en producción es subir, reordenar, elegir portada y eliminar fotos desde el panel.

## Logs

Logs JSON de una línea por evento (`timestamp`, `level`, `event`). Eventos útiles: `product_created`, `product_image_upload_failed`, `inventory_adjustment_completed`, `healthcheck_failed`, `admin_bootstrap_*`. No se registran contraseñas, tokens ni contenido de mensajes.

## Dominio y HTTPS

1. `web` → **Networking → Custom Domain**. Crear los registros `CNAME` y `TXT` que indica Railway. También se puede declarar en `.railway/railway.ts` con `domains: ["tienda.example"]`; los registros DNS siguen siendo manuales.
2. Para un dominio raíz, usar un DNS con ALIAS o CNAME flattening.
3. Esperar el certificado (Let's Encrypt automático).
4. Actualizar `SITE_URL` al dominio definitivo; Railway redeploya.
5. Verificar `/robots.txt`, `/sitemap.xml` y canonical.

## Seguridad en producción

- Cookie de sesión `__Secure-…`, `HttpOnly`, `Secure`, `SameSite=Lax`, cifrada con `AUTH_SECRET`, 8 h de vida.
- Las Server Actions de Next verifican el `Origin` (protección CSRF). Todas las mutaciones admin llaman `requireAdmin()` en servidor, que revalida cuenta activa y cambio de contraseña contra la base.
- Login con mensaje genérico, Argon2id y bloqueo persistente: 5 intentos fallidos por IP o cuenta en 15 min.
- Cabeceras CSP, HSTS, `X-Frame-Options: DENY` y `nosniff`.
- `/admin` con `noindex` y bloqueado en `robots.txt`.

## Checklist de puesta en producción

- [ ] PostgreSQL con volumen, sólo red privada, backup programado y backup manual previo al lanzamiento.
- [ ] `railway config plan` revisado sin eliminaciones inesperadas.
- [ ] Variables obligatorias cargadas sin placeholders. `AUTH_SECRET` guardado en un gestor de secretos.
- [ ] Pre-deploy exitoso: migraciones aplicadas.
- [ ] `/api/health` devuelve `200`.
- [ ] Administrador creado y variables `BOOTSTRAP_ADMIN_*` eliminadas.
- [ ] `npm run cloudinary:check -- --upload` exitoso y ciclo subir/portada/eliminar probado desde el panel.
- [ ] Productos e imágenes persisten tras un redeploy.
- [ ] Productos demostrativos ausentes y textos comerciales aprobados.
- [ ] WhatsApp configurado en `/admin/configuracion`.
- [ ] Dominio verificado y `SITE_URL` definitivo.
- [ ] Prueba en móvil y escritorio, incluyendo un pedido de prueba sin cobro.
