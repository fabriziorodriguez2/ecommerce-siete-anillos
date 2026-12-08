const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL es obligatoria para las pruebas de integración");

const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");
if (!databaseName.endsWith("_test")) {
  throw new Error("Las pruebas de integración sólo pueden usar una base cuyo nombre termine en _test");
}

process.env.DATABASE_URL = testDatabaseUrl;
process.env.AUTH_SECRET ??= "integration-test-secret-with-at-least-32-characters";
process.env.SITE_URL ??= "http://127.0.0.1:3000";
