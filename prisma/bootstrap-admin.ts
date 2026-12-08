import "dotenv/config";

import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";

import { PrismaClient } from "../src/generated/prisma/client";

const inputSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgresql://"),
  BOOTSTRAP_ADMIN_EMAIL: z.string().trim().toLowerCase().email(),
  BOOTSTRAP_ADMIN_NAME: z.string().trim().min(2).max(100),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(16).max(128),
});

async function main() {
  const input = inputSchema.parse(process.env);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: input.DATABASE_URL }) });
  try {
    const existing = await prisma.user.findUnique({ where: { email: input.BOOTSTRAP_ADMIN_EMAIL } });
    if (existing) throw new Error("Ya existe una cuenta con ese correo; el bootstrap no modifica credenciales existentes.");
    const passwordHash = await hash(input.BOOTSTRAP_ADMIN_PASSWORD, {
      algorithm: 2,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
      outputLen: 32,
    });
    await prisma.user.create({
      data: { email: input.BOOTSTRAP_ADMIN_EMAIL, name: input.BOOTSTRAP_ADMIN_NAME, passwordHash },
    });
    console.info(JSON.stringify({ level: "info", event: "admin_bootstrap_completed" }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    level: "error",
    event: "admin_bootstrap_failed",
    reason: error instanceof z.ZodError ? "invalid_environment" : "operation_failed",
  }));
  process.exit(1);
});
