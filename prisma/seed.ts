import "dotenv/config";

import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { seedAdminSchema } from "../src/modules/auth/validation";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL es obligatoria para ejecutar el seed");

const adminInput = seedAdminSchema.parse(process.env);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const demoCategories = [
  { name: "Anillos", slug: "anillos", sortOrder: 1 },
  { name: "Collares", slug: "collares", sortOrder: 2 },
  { name: "Pulseras", slug: "pulseras", sortOrder: 3 },
] as const;

const demoProducts = [
  {
    sku: "DEMO-001",
    name: "Anillo demostrativo editorial",
    slug: "demo-anillo-editorial",
    description: "Producto demostrativo para validar el entorno de desarrollo.",
    priceMinor: 189000n,
    stockOnHand: 5,
    material: "SILVER_925" as const,
    categorySlug: "anillos",
  },
  {
    sku: "DEMO-002",
    name: "Collar demostrativo esencial",
    slug: "demo-collar-esencial",
    description: "Producto demostrativo para validar el entorno de desarrollo.",
    priceMinor: 249000n,
    stockOnHand: 3,
    material: "SILVER_950" as const,
    categorySlug: "collares",
  },
] as const;

async function main() {
  const passwordHash = await hash(adminInput.SEED_ADMIN_PASSWORD, {
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    outputLen: 32,
  });
  const user = await prisma.user.upsert({
    where: { email: adminInput.SEED_ADMIN_EMAIL },
    update: {
      name: adminInput.SEED_ADMIN_NAME,
      passwordHash,
      passwordChangedAt: new Date(),
      isActive: true,
    },
    create: {
      email: adminInput.SEED_ADMIN_EMAIL,
      name: adminInput.SEED_ADMIN_NAME,
      passwordHash,
    },
  });

  for (const category of demoCategories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, sortOrder: category.sortOrder, isActive: true },
      create: category,
    });
  }

  for (const productInput of demoProducts) {
    const existing = await prisma.product.findUnique({ where: { sku: productInput.sku } });
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: productInput.categorySlug } });
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          categoryId: category.id,
          name: productInput.name,
          slug: productInput.slug,
          description: productInput.description,
          priceMinor: productInput.priceMinor,
          material: productInput.material,
        },
      });
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          categoryId: category.id,
          sku: productInput.sku,
          name: productInput.name,
          slug: productInput.slug,
          description: productInput.description,
          priceMinor: productInput.priceMinor,
          material: productInput.material,
          stockOnHand: productInput.stockOnHand,
          status: "DRAFT",
        },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          userId: user.id,
          type: "OPENING_BALANCE",
          quantityDelta: productInput.stockOnHand,
          balanceAfter: productInput.stockOnHand,
          reason: "Saldo inicial del seed de desarrollo",
          idempotencyKey: `seed:opening:${product.sku}`,
        },
      });
    });
  }

  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {
      whatsappPhone: "59897774665",
      whatsappIntro: "Hola, quiero consultar por estas piezas:",
      updatedById: user.id,
    },
    create: {
      id: 1,
      whatsappPhone: "59897774665",
      whatsappIntro: "Hola, quiero consultar por estas piezas:",
      updatedById: user.id,
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : "Falló el seed");
    await prisma.$disconnect();
    process.exit(1);
  });
