import "dotenv/config";

import { createInterface } from "node:readline/promises";

import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";

import { PrismaClient } from "../src/generated/prisma/client";
import { bootstrapAdminInputSchema, bootstrapInitialAdmin, type BootstrapAdminInput } from "../src/modules/auth/bootstrap";

/**
 * Alta del primer administrador. Credenciales por variables temporales
 * (BOOTSTRAP_ADMIN_EMAIL / _NAME / _PASSWORD) o, si faltan y hay terminal, por entrada interactiva
 * con la contraseña oculta. Nunca imprime credenciales. Si ya existe un administrador, no hace nada.
 *
 * `--if-configured` (usado por `npm run release` en el pre-deploy de Railway): si las tres variables
 * no están definidas termina sin error y sin preguntar, para no bloquear despliegues normales.
 */

const ifConfigured = process.argv.includes("--if-configured");

function log(level: "info" | "error", event: string, extra: Record<string, string> = {}) {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...extra });
  if (level === "error") console.error(line);
  else console.info(line);
}

function askHidden(question: string) {
  return new Promise<string>((resolve, reject) => {
    const stdin = process.stdin;
    let value = "";
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          cleanup();
          reject(new Error("cancelled"));
          return;
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    };
    process.stdout.write(question);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function readInput(): Promise<BootstrapAdminInput> {
  const { BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_PASSWORD } = process.env;
  if (BOOTSTRAP_ADMIN_EMAIL && BOOTSTRAP_ADMIN_NAME && BOOTSTRAP_ADMIN_PASSWORD) {
    return { email: BOOTSTRAP_ADMIN_EMAIL, name: BOOTSTRAP_ADMIN_NAME, password: BOOTSTRAP_ADMIN_PASSWORD };
  }
  if (!process.stdin.isTTY) throw new MissingInputError();

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = BOOTSTRAP_ADMIN_EMAIL ?? (await rl.question("Correo del administrador: "));
  const name = BOOTSTRAP_ADMIN_NAME ?? (await rl.question("Nombre visible: "));
  rl.close();
  const password = await askHidden("Contraseña (mínimo 16 caracteres, no se muestra): ");
  const confirmation = await askHidden("Repetí la contraseña: ");
  if (password !== confirmation) throw new PasswordMismatchError();
  return { email, name, password };
}

class MissingInputError extends Error {}
class PasswordMismatchError extends Error {}

async function main() {
  const databaseUrl = z.string().url().startsWith("postgresql://").parse(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    if ((await prisma.user.count()) > 0) {
      log("info", "admin_bootstrap_skipped", { reason: "admin_already_exists" });
      return;
    }
    const { BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_PASSWORD } = process.env;
    if (ifConfigured && !(BOOTSTRAP_ADMIN_EMAIL && BOOTSTRAP_ADMIN_NAME && BOOTSTRAP_ADMIN_PASSWORD)) {
      log("info", "admin_bootstrap_skipped", { reason: "not_configured" });
      return;
    }
    const input = await readInput();
    bootstrapAdminInputSchema.parse(input);
    const result = await bootstrapInitialAdmin(prisma, input);
    log("info", result === "created" ? "admin_bootstrap_completed" : "admin_bootstrap_skipped", {
      ...(result === "skipped" ? { reason: "admin_already_exists" } : {}),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const reason = error instanceof z.ZodError
    ? `invalid_input: ${error.issues.map((issue) => issue.path.join(".") || "value").join(", ")}`
    : error instanceof MissingInputError
      ? "missing_credentials: definí BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME y BOOTSTRAP_ADMIN_PASSWORD o ejecutá en una terminal interactiva"
      : error instanceof PasswordMismatchError
        ? "password_mismatch"
        : "operation_failed";
  log("error", "admin_bootstrap_failed", { reason });
  process.exit(1);
});
