import { hash } from "@node-rs/argon2";
import { z } from "zod";

import type { PrismaClient } from "@/generated/prisma/client";

// Sin "server-only": este módulo también lo ejecuta el script CLI `npm run admin:bootstrap`.

const ARGON2ID_OPTIONS = {
  algorithm: 2,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

// Clave arbitraria y fija del advisory lock que serializa bootstraps concurrentes.
const BOOTSTRAP_LOCK_KEY = 7_104_202_611;

const bootstrapAdminInputSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  name: z.string().trim().min(2).max(100),
  password: z.string().min(16, "La contraseña debe tener al menos 16 caracteres").max(128),
});

type BootstrapAdminInput = z.input<typeof bootstrapAdminInputSchema>;
type BootstrapResult = "created" | "skipped";

/**
 * Crea la primera cuenta administradora. Si ya existe cualquier administrador no hace nada:
 * el comando puede repetirse sin sobrescribir ni reiniciar credenciales existentes.
 */
async function bootstrapInitialAdmin(prisma: PrismaClient, rawInput: BootstrapAdminInput): Promise<BootstrapResult> {
  const input = bootstrapAdminInputSchema.parse(rawInput);
  if ((await prisma.user.count()) > 0) return "skipped";

  const passwordHash = await hash(input.password, ARGON2ID_OPTIONS);
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOTSTRAP_LOCK_KEY})`;
    if ((await tx.user.count()) > 0) return "skipped";
    const admin = await tx.user.create({ data: { email: input.email, name: input.name, passwordHash } });
    await tx.storeSettings.create({
      data: {
        id: 1,
        whatsappPhone: "59897774665",
        whatsappIntro: "Hola, quiero consultar por estas piezas:",
        updatedById: admin.id,
      },
    });
    return "created";
  });
}

export { ARGON2ID_OPTIONS, bootstrapAdminInputSchema, bootstrapInitialAdmin, type BootstrapAdminInput, type BootstrapResult };
