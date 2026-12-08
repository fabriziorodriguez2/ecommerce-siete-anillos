# Alta del administrador inicial

## Reglas

- No hay registro público de administradores ni usuarios predeterminados.
- La contraseña nunca se escribe en el repositorio, en logs ni en archivos.
- Se guarda sólo como hash Argon2id.
- El bootstrap crea **una** cuenta y sólo si la tabla de administradores está vacía. Si ya existe cualquier administrador termina sin cambios (`admin_bootstrap_skipped`), así que repetirlo o dejarlo en el pre-deploy no sobrescribe ni reinicia credenciales.
- Un advisory lock de PostgreSQL impide que dos ejecuciones simultáneas creen dos cuentas.

Requisitos de los datos: correo válido (se guarda en minúsculas), nombre de 2 a 100 caracteres, contraseña de 16 a 128 caracteres. Recomendado: una frase larga generada por un gestor de contraseñas.

## Opción A — Railway, con variables temporales (recomendada)

1. En el servicio web → **Variables**, agregar:
   - `BOOTSTRAP_ADMIN_EMAIL`
   - `BOOTSTRAP_ADMIN_NAME`
   - `BOOTSTRAP_ADMIN_PASSWORD`
2. Desplegar. El pre-deploy (`npm run release`) aplica migraciones y crea la cuenta. En los logs del pre-deploy debe verse `{"event":"admin_bootstrap_completed"}`.
3. Ingresar en `/admin/login`.
4. **Eliminar las tres variables** inmediatamente. El redeploy mostrará `admin_bootstrap_skipped` (`not_configured`).

## Opción B — Terminal interactiva, sin guardar la contraseña en Railway

Desde una sesión con acceso a la base (por ejemplo `railway ssh` al servicio web, o localmente con la URL de la base):

```bash
npm run admin:bootstrap
```

Si faltan las variables `BOOTSTRAP_ADMIN_*` y hay terminal, pide correo, nombre y contraseña (oculta, con confirmación). Sin terminal y sin variables falla con `missing_credentials` sin tocar nada.

## Resultados posibles

| Log | Significado |
|---|---|
| `admin_bootstrap_completed` | Cuenta creada. |
| `admin_bootstrap_skipped` / `admin_already_exists` | Ya había un administrador; no se cambió nada. |
| `admin_bootstrap_skipped` / `not_configured` | Pre-deploy sin variables; comportamiento normal. |
| `admin_bootstrap_failed` / `invalid_input: …` | Dato inválido (nombra el campo, nunca su valor). |
| `admin_bootstrap_failed` / `password_mismatch` | La confirmación no coincide (modo interactivo). |

## Después del primer ingreso

1. `/admin/categorias`: crear las categorías reales.
2. `/admin/productos/nuevo`: crear productos y cargar fotos (ver [admin-guide.md](admin-guide.md)).
3. `/admin/configuracion`: número de WhatsApp y texto introductorio aprobados.

## Pendiente conocido

No hay pantalla de cambio o recuperación de contraseña ni alta de administradores adicionales. Ante pérdida de acceso, un responsable técnico debe intervenir directamente en la base con un procedimiento acordado; no reutilizar el bootstrap para eso (está diseñado para no tocar cuentas existentes).

## Desarrollo local

`npm run db:seed` crea un administrador desde `SEED_ADMIN_*` y catálogo demostrativo. **Sólo para desarrollo**: reemplaza la contraseña de esa cuenta en cada ejecución. Nunca usarlo en Railway.
