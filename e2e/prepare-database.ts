import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { ARGON2ID_OPTIONS } from "../src/modules/auth/bootstrap";

import { e2eAdmin, e2eDatabaseUrl } from "./env";
import { seedVariantFixtures } from "./variant-fixtures";

// Se ejecuta con tsx desde global-setup.ts (el cliente Prisma generado es ESM).
async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: e2eDatabaseUrl() }) });
  try {
    const passwordHash = await hash(e2eAdmin.password, ARGON2ID_OPTIONS);
    const admin = await prisma.user.upsert({
      where: { email: e2eAdmin.email },
      update: { passwordHash, isActive: true },
      create: { email: e2eAdmin.email, name: "QA E2E", passwordHash },
    });
    // Ventanas de throttling de corridas anteriores no deben bloquear el login de la prueba.
    await prisma.authThrottle.deleteMany();
    await prisma.publicThrottle.deleteMany();
    await prisma.storeSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, whatsappPhone: "59899000000", whatsappIntro: "Hola, quiero consultar:", updatedById: admin.id },
    });
    await seedVariantFixtures(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "No se pudo preparar la base E2E");
  process.exit(1);
});
