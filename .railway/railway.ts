/**
 * Infraestructura de Siete Anillos en Railway (Infrastructure as Code).
 *
 * Reemplaza a `railway.json`: Railway no lee Config as Code en servicios nuevos y deja de
 * leerlo en servicios existentes el 2027-01-01. Railway tampoco lee este archivo al desplegar:
 * se aplica con la CLI (`railway config plan` y luego `railway config apply`).
 * Ver docs/railway-deployment.md.
 *
 * Reglas:
 * - Nunca escribir secretos acá. Los valores sensibles usan `preserve()`: Railway conserva el
 *   valor cargado en el dashboard y este archivo sólo declara que la variable existe.
 * - Las variables BOOTSTRAP_ADMIN_* NO se declaran a propósito: se cargan temporalmente en el
 *   dashboard para crear el primer administrador y luego se eliminan (docs/admin-setup.md).
 * - Un `apply` en modo de archivo único elimina recursos y variables que no estén declarados.
 *   Revisar siempre `railway config plan` antes de aplicar.
 */
import { defineRailway, github, postgres, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const database = postgres("postgres");

  const web = service("web", {
    source: github("fabriziorodriguez2/ecommerce-siete-anillos", { branch: "main" }),
    build: {
      builder: "RAILPACK",
      // `npm ci` ejecuta `postinstall` → `prisma generate`; Node 24 se fija con `engines.node`.
      buildCommand: "npm run build",
    },
    deploy: {
      startCommand: "npm run start",
      // Migraciones versionadas + bootstrap del primer administrador sólo si está configurado.
      preDeployCommand: ["npm run release"],
      preDeployTimeoutSeconds: 300,
      healthcheckPath: "/api/health",
      healthcheckTimeout: 120,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 10,
    },
    env: {
      DATABASE_URL: database.env.DATABASE_URL,
      AUTH_SECRET: preserve(),
      SITE_URL: preserve(),
      CLOUDINARY_CLOUD_NAME: preserve(),
      CLOUDINARY_API_KEY: preserve(),
      CLOUDINARY_API_SECRET: preserve(),
    },
  });

  return project("siete-anillos", {
    resources: [database, web],
  });
});
