import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { recordOpeningBalance } from "@/modules/persistence/inventory-service";
import { withSerializableRetry } from "@/modules/persistence/transaction";
import { saveVariantConfiguration } from "@/modules/persistence/variant-service";
import {
  categoryInputSchema,
  collectionInputSchema,
  productCreateInputSchema,
  productInputSchema,
  sizeGuideSchema,
  storeSettingsSchema,
  variantConfigurationSchema,
} from "@/modules/persistence/validation";

class CatalogConflictError extends Error {}

function skuFromCreationKey(creationKey: string) {
  return `SA-${creationKey.replaceAll("-", "").toUpperCase()}`;
}

async function createProduct(input: unknown, adminUserId: string) {
  const { initialStock, creationKey, ...product } = productCreateInputSchema.parse(input);
  const prisma = getPrisma();
  const sku = skuFromCreationKey(creationKey);
  const existing = await prisma.product.findUnique({ where: { sku } });
  if (existing) return existing;

  try {
    return await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({ data: { ...product, sku, stockOnHand: 0 } });
      const movement = await recordOpeningBalance(tx, { productId: created.id, quantity: initialStock, adminUserId });
      return movement ? { ...created, stockOnHand: movement.balanceAfter } : created;
    });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const retried = await prisma.product.findUnique({ where: { sku } });
      if (retried) return retried;
    }
    throw error;
  }
}

async function updateProduct(id: string, input: unknown) {
  const product = productInputSchema.parse(input);
  return getPrisma().product.update({ where: { id }, data: product });
}

/** Guarda la ficha y sus variantes como una sola operación: si algo falla no cambia nada. */
async function updateProductWithVariants(id: string, input: unknown, variantsInput: unknown, adminUserId: string) {
  const product = productInputSchema.parse(input);
  const variants = variantConfigurationSchema.parse(variantsInput);
  return withSerializableRetry(() =>
    getPrisma().$transaction(
      async (tx) => {
        const updated = await tx.product.update({ where: { id }, data: product });
        await saveVariantConfiguration(tx, id, variants, adminUserId);
        return updated;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 20_000 },
    ),
  );
}

async function createCollection(input: unknown) {
  return getPrisma().collection.create({ data: collectionInputSchema.parse(input) });
}

async function updateCollection(id: string, input: unknown) {
  return getPrisma().collection.update({ where: { id }, data: collectionInputSchema.parse(input) });
}

/** Los productos no se tocan: sólo dejan de pertenecer a la colección. */
async function deleteCollection(id: string) {
  return getPrisma().collection.delete({ where: { id } });
}

async function updateSizeGuide(input: unknown, adminUserId: string) {
  const { rows, ...settings } = sizeGuideSchema.parse(input);
  return getPrisma().$transaction(async (tx) => {
    await tx.ringSizeEquivalence.deleteMany();
    await tx.ringSizeEquivalence.createMany({ data: rows });
    return tx.sizeGuideSettings.upsert({
      where: { id: 1 },
      update: { ...settings, updatedById: adminUserId },
      create: { id: 1, ...settings, updatedById: adminUserId },
    });
  });
}

async function createCategory(input: unknown) {
  const category = categoryInputSchema.parse(input);
  return getPrisma().category.create({ data: category });
}

async function updateCategory(id: string, input: unknown) {
  const category = categoryInputSchema.parse(input);
  return getPrisma().category.update({ where: { id }, data: category });
}

async function deleteProduct(id: string) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id },
      include: {
        images: { select: { cloudinaryPublicId: true } },
        _count: { select: { orderItems: true, inventoryMovements: true } },
      },
    });
    if (!product) throw new CatalogConflictError("El producto no existe.");
    if (product._count.orderItems > 0 || product._count.inventoryMovements > 0) {
      throw new CatalogConflictError("El producto tiene historial y debe archivarse en lugar de eliminarse.");
    }
    // Sin movimientos ni pedidos, las variantes tampoco tienen historial que conservar.
    await tx.productVariant.deleteMany({ where: { productId: id } });
    await tx.product.delete({ where: { id } });
    return product.images.map((image) => image.cloudinaryPublicId);
  });
}

async function deleteCategory(id: string) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const category = await tx.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw new CatalogConflictError("La categoría no existe.");
    if (category._count.products > 0) {
      throw new CatalogConflictError("La categoría contiene productos y no se puede eliminar.");
    }
    return tx.category.delete({ where: { id } });
  });
}

async function updateStoreSettings(input: unknown, adminUserId: string) {
  const settings = storeSettingsSchema.parse(input);
  return getPrisma().storeSettings.upsert({
    where: { id: 1 },
    update: { ...settings, updatedById: adminUserId },
    create: { id: 1, ...settings, updatedById: adminUserId },
  });
}

export {
  CatalogConflictError,
  createCategory,
  createCollection,
  createProduct,
  deleteCategory,
  deleteCollection,
  deleteProduct,
  updateCategory,
  updateCollection,
  updateProduct,
  updateProductWithVariants,
  updateSizeGuide,
  updateStoreSettings,
  skuFromCreationKey,
};
