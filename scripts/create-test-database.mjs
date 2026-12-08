import "dotenv/config";

import pg from "pg";

const connectionString = process.env.TEST_DATABASE_URL ?? process.env.E2E_DATABASE_URL;
if (!connectionString) throw new Error("Definí TEST_DATABASE_URL o E2E_DATABASE_URL");

const target = new URL(connectionString);
const databaseName = target.pathname.replace(/^\//, "");
if (!/^[a-z0-9_]+$/.test(databaseName) || !databaseName.endsWith("_test")) {
  throw new Error("La base descartable debe tener un nombre simple terminado en _test");
}

const maintenance = new URL(target);
maintenance.pathname = "/postgres";
const client = new pg.Client({ connectionString: maintenance.toString() });
await client.connect();
try {
  const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [databaseName]);
  if (existing.rowCount === 0) await client.query(`CREATE DATABASE "${databaseName}"`);
  console.info(`Base aislada lista: ${databaseName}`);
} finally {
  await client.end();
}
