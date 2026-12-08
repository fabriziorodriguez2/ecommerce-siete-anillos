import { execSync } from "node:child_process";

import { e2eDatabaseUrl } from "./env";

/**
 * Prepara la base aislada de E2E: migraciones versionadas, cuenta QA y configuración de WhatsApp.
 * Sólo opera sobre una base cuyo nombre termina en `_test`; nunca toca desarrollo ni producción.
 */
export default function globalSetup() {
  const env = { ...process.env, DATABASE_URL: e2eDatabaseUrl() };
  execSync("npx prisma migrate deploy", { stdio: "ignore", env });
  execSync("npx tsx e2e/prepare-database.ts", { stdio: "inherit", env });
}
