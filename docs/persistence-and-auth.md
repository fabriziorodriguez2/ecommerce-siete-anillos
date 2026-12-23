# Persistencia y autenticación administrativa

## Alcance

La aplicación utiliza PostgreSQL y Prisma ORM 7.10.1. La migración inicial versionada crea las entidades `User`, `Category`, `Product`, `ProductImage`, `Order`, `OrderItem`, `InventoryMovement`, `OrderStatusHistory` y `StoreSettings`. `AuthThrottle` y `PublicThrottle` conservan claves HMAC para limitar login y creación pública de solicitudes sin almacenar identidades en claro.

El panel lee datos reales y persiste productos, categorías, ajustes de inventario, transiciones de pedidos y configuración de WhatsApp. La tienda pública, Cloudinary y la creación de solicitudes desde el carrito están conectados; no existen pagos ni automatización de WhatsApp.

## Variables de entorno

Copiar `.env.example` como `.env.local` para desarrollo y reemplazar todos los placeholders:

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL directa usada por Prisma y `pg`. |
| `AUTH_SECRET` | Secreto aleatorio de al menos 32 caracteres para cifrar sesiones y derivar claves de throttling. |
| `SITE_URL` | URL canónica HTTPS usada por metadata, robots y sitemap. |
| `CLOUDINARY_CLOUD_NAME` | Product environment de Cloudinary. |
| `CLOUDINARY_API_KEY` | API key privada para uploads/deletes firmados. |
| `CLOUDINARY_API_SECRET` | Secreto privado de Cloudinary. |
| `SEED_ADMIN_EMAIL` | Correo normalizado del administrador creado por el seed. Sólo se lee al ejecutar el seed. |
| `SEED_ADMIN_NAME` | Nombre visible del administrador de desarrollo. |
| `SEED_ADMIN_PASSWORD` | Contraseña de desarrollo, mínimo 12 caracteres. Nunca reutilizar una contraseña real. |
| `TEST_DATABASE_URL` | Base PostgreSQL aislada cuyo nombre debe terminar en `_test`. |

Generar un secreto local:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

En Railway, las variables anteriores deben configurarse como privadas del servicio. Las variables de seed, bootstrap y pruebas no son necesarias en ejecución normal. Consultar `docs/railway-deployment.md` para producción y `docs/admin-setup.md` para el primer administrador.

## Comandos de base de datos

```bash
# Regenerar el cliente tipado
npm run db:generate

# Crear y aplicar una migración durante desarrollo
npm run db:migrate -- --name descripcion_del_cambio

# Aplicar únicamente migraciones versionadas en staging/producción
npm run db:deploy

# Ejecutar el seed de desarrollo
npm run db:seed

# Inspección local
npm run db:studio
```

El release command recomendado en Railway es `npm run db:deploy`. Nunca usar `migrate reset` ni `db push` contra staging o producción. Antes de una migración destructiva se requiere backup y un plan expand/contract.

## Seed

El seed requiere las tres variables `SEED_ADMIN_*`, crea o actualiza un único administrador con Argon2id y agrega categorías/productos inequívocamente demostrativos. Al volver a ejecutarlo actualiza la contraseña y, por diseño, invalida las sesiones anteriores mediante `password_changed_at`. No contiene credenciales ni teléfonos reales en el repositorio.

## Autenticación y autorización

- No existe registro público.
- Las contraseñas se almacenan con Argon2id.
- La sesión dura ocho horas y se guarda en una cookie cifrada A256GCM, `httpOnly`, `sameSite=lax` y `secure` en producción.
- `proxy.ts` hace solamente una comprobación optimista de presencia de cookie.
- `requireAdmin()` descifra la sesión y vuelve a consultar PostgreSQL para verificar usuario activo, identidad y revisión de contraseña.
- Cambiar la contraseña o desactivar el usuario revoca inmediatamente su acceso en la siguiente comprobación.
- Los errores de login son genéricos y los intentos fallidos usan throttling persistente por clave HMAC de correo/IP.
- Cada consulta y Server Action administrativa vuelve a ejecutar autorización server-side; el layout protegido no es la única defensa.

## Dinero e inventario

Todos los importes se almacenan en unidades monetarias menores mediante `BIGINT` (`price_minor`, `subtotal_minor`, `unit_price_minor`, `line_total_minor`). Los DTO serializan esos valores como strings y los cálculos usan BigInt.

El stock sólo cambia dentro de servicios transaccionales. Confirmar una orden usa aislamiento `Serializable`, decrementos condicionados y claves únicas de idempotencia. Una falta de stock revierte todos los ítems. Cancelar una orden confirmada repone una vez; repetir confirmación o cancelación no duplica movimientos.

## Pruebas

Las pruebas normales no requieren PostgreSQL:

```bash
npm test
```

Las pruebas de integración exigen una base descartable y rechazan cualquier nombre que no termine en `_test`:

```powershell
$env:TEST_DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/siete_anillos_test"
$env:AUTH_SECRET="un-secreto-exclusivo-de-pruebas-de-al-menos-32-caracteres"
npm run test:integration
```

La suite verifica constraints reales, unicidad, stock no negativo, sesión/revocación, confirmación concurrente, rollback multiítem e idempotencia de confirmación/cancelación.

### Pruebas E2E (Playwright)

Corren contra un build de producción (`npm run start` en el puerto 3100, que debe estar libre) y contra la misma base descartable `_test`, nunca la de desarrollo. El `globalSetup` aplica migraciones, crea o actualiza la cuenta QA (`E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`, con valores por defecto sólo válidos para esa base), limpia ventanas de throttling y asegura la configuración de WhatsApp. WhatsApp no se abre: la navegación a `wa.me` se intercepta.

```powershell
$env:TEST_DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/siete_anillos_test"   # o E2E_DATABASE_URL
npm run build
npm run test:e2e
```

Cubren cabeceras de seguridad y protección del panel; el flujo categoría → producto → stock → catálogo → carrito → solicitud → confirmación → cancelación con verificación de inventario; y el catálogo a 320 px sin desborde ni violaciones axe. Cada corrida agrega datos con sufijo único a la base de pruebas.

Para usar un Chromium ya instalado, definir `PLAYWRIGHT_CHROMIUM_PATH`; en ese caso no se graban videos.
