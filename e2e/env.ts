import "dotenv/config";

/** Credenciales exclusivas de la base E2E descartable; no corresponden a ninguna cuenta real. */
const e2eAdmin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "qa-admin@example.invalid",
  password: process.env.E2E_ADMIN_PASSWORD ?? "Qa-Only-Password-2026!",
};

/** URL de la base E2E: `E2E_DATABASE_URL` o, si falta, `TEST_DATABASE_URL`. Debe terminar en `_test`. */
function e2eDatabaseUrl() {
  const value = process.env.E2E_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
  if (!value) throw new Error("Definí E2E_DATABASE_URL o TEST_DATABASE_URL para correr las pruebas E2E");
  const databaseName = new URL(value).pathname.replace(/^\//, "");
  if (!databaseName.endsWith("_test")) {
    throw new Error("Las pruebas E2E sólo pueden usar una base cuyo nombre termine en _test");
  }
  return value;
}

export { e2eAdmin, e2eDatabaseUrl };
