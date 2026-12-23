import "server-only";

import type { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { combinationKey } from "@/modules/catalog";
import { changeStock, recordMovement, transferStock } from "@/modules/persistence/inventory-service";
import type { variantConfigurationSchema } from "@/modules/persistence/validation";

/** Error de negocio con mensaje apto para mostrar en el panel. */
class VariantConfigurationError extends Error {}

type VariantConfiguration = z.output<typeof variantConfigurationSchema>;
type Context = { productId: string; adminUserId: string; saveKey: string };

const liveVariants = (productId: string) => ({ productId, archivedAt: null });

/** Devuelve todas las unidades de una variante al saldo sin asignar del producto. */
async function releaseStock(tx: Prisma.TransactionClient, variant: { id: string; stockOnHand: number }, context: Context, reason: string) {
  if (variant.stockOnHand === 0) return;
  await transferStock(tx, {
    productId: context.productId,
    variantId: variant.id,
    quantity: -variant.stockOnHand,
    adminUserId: context.adminUserId,
    reason,
    idempotencyKey: `release:${context.saveKey}:${variant.id}`,
  });
}

/** Vuelve el producto a simple: el stock de las variantes pasa a ser el stock del producto. */
async function disableVariants(tx: Prisma.TransactionClient, context: Context) {
  const variants = await tx.productVariant.findMany({ where: liveVariants(context.productId) });
  for (const variant of variants) await releaseStock(tx, variant, context, "Variantes desactivadas: el stock vuelve al producto");
  await tx.product.update({ where: { id: context.productId }, data: { hasVariants: false } });
}

async function removeVariant(tx: Prisma.TransactionClient, variantId: string, context: Context) {
  const variant = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId } });
  await releaseStock(tx, variant, context, `Combinación eliminada: ${variant.title}`);
  const [orderItems, movements] = await Promise.all([
    tx.orderItem.count({ where: { variantId } }),
    tx.inventoryMovement.count({ where: { variantId } }),
  ]);
  if (orderItems + movements === 0) {
    await tx.productVariant.delete({ where: { id: variantId } });
    return;
  }
  // Con historial no se borra: deja de ofrecerse y libera su combinación y su SKU.
  await tx.productVariantValue.deleteMany({ where: { variantId } });
  await tx.productVariant.update({
    where: { id: variantId },
    data: { isActive: false, archivedAt: new Date(), combinationKey: `archived:${variantId}`, sku: null },
  });
}

async function applyStock(tx: Prisma.TransactionClient, input: VariantConfiguration, context: Context) {
  const product = await tx.product.findUniqueOrThrow({ where: { id: context.productId }, select: { stockOnHand: true } });
  const variants = new Map((await tx.productVariant.findMany({ where: liveVariants(context.productId) })).map((item) => [item.id, item]));
  const changes = [];
  for (const item of input.variants) {
    const variant = variants.get(item.id);
    if (!variant) throw new VariantConfigurationError("Una combinación cambió mientras editabas. Recargá la página.");
    const idempotencyKey = `variant-edit:${context.saveKey}:${item.id}`;
    if (await tx.inventoryMovement.count({ where: { idempotencyKey } })) continue;
    if (item.stock === item.expectedStock) continue;
    if (variant.stockOnHand !== item.expectedStock) {
      throw new VariantConfigurationError(
        `El stock de ${variant.title} cambió mientras editabas (ahora hay ${variant.stockOnHand}). Recargá la página y volvé a intentarlo.`,
      );
    }
    changes.push({ variant, idempotencyKey, delta: item.stock - item.expectedStock });
  }

  const added = changes.reduce((total, change) => total + Math.max(0, change.delta), 0);
  const unassigned = product.stockOnHand;
  if (unassigned > 0 && added > unassigned) {
    throw new VariantConfigurationError(
      `Estás asignando ${added} unidades y sólo hay ${unassigned} sin asignar. Distribuí primero esas unidades; la mercadería nueva se suma después.`,
    );
  }
  const needsReason = changes.some((change) => change.delta < 0 || unassigned === 0);
  if (needsReason && input.stockReason.length < 3) {
    throw new VariantConfigurationError("Indicá el motivo del cambio de stock.");
  }
  for (const { variant, idempotencyKey, delta } of changes) {
    if (delta > 0 && unassigned > 0) {
      await transferStock(tx, {
        productId: context.productId,
        variantId: variant.id,
        quantity: delta,
        adminUserId: context.adminUserId,
        reason: `Stock distribuido a ${variant.title}`,
        idempotencyKey,
      });
      continue;
    }
    const balanceAfter = await changeStock(tx, { productId: context.productId, variantId: variant.id }, delta);
    if (balanceAfter === null) throw new VariantConfigurationError(`No hay stock suficiente en ${variant.title}.`);
    await recordMovement(tx, {
      productId: context.productId,
      variantId: variant.id,
      userId: context.adminUserId,
      type: "MANUAL_ADJUSTMENT",
      quantityDelta: delta,
      balanceAfter,
      reason: input.stockReason,
      idempotencyKey,
    });
  }
}

/**
 * Guarda características, combinaciones y stock de un producto. Debe ejecutarse dentro de una
 * transacción serializable. Al activar variantes, el stock existente queda "sin asignar" hasta que
 * se distribuye explícitamente: nunca se copia ni se suma dos veces.
 */
async function saveVariantConfiguration(
  tx: Prisma.TransactionClient,
  productId: string,
  input: VariantConfiguration,
  adminUserId: string,
) {
  const context: Context = { productId, adminUserId, saveKey: input.saveKey };
  const product = await tx.product.findUniqueOrThrow({
    where: { id: productId },
    select: { hasVariants: true, images: { select: { id: true } } },
  });
  if (!input.enabled) {
    if (product.hasVariants) await disableVariants(tx, context);
    return;
  }

  const keptIds = new Set(input.variants.map((variant) => variant.id));
  const existing = await tx.productVariant.findMany({ where: liveVariants(productId), select: { id: true } });
  const existingIds = new Set(existing.map((variant) => variant.id));
  for (const { id } of existing) if (!keptIds.has(id)) await removeVariant(tx, id, context);

  // Libera claves únicas para permitir intercambios (dos variantes que permutan SKU o valores).
  await tx.$executeRaw`UPDATE "product_variants" SET "combination_key" = 'pending:' || "id", "sku" = NULL WHERE "product_id" = ${productId}::uuid AND "archived_at" IS NULL`;
  await tx.productOption.deleteMany({ where: { productId } });

  const imageIds = new Set(product.images.map((image) => image.id));
  await tx.productOption.createMany({
    data: input.options.map((option, sortOrder) => ({ id: option.id, productId, name: option.name, kind: option.kind, sortOrder })),
  });
  await tx.productOptionValue.createMany({
    data: input.options.flatMap((option) =>
      option.values.map((value, sortOrder) => ({
        id: value.id,
        optionId: option.id,
        label: value.label,
        colorHex: option.kind === "COLOR" ? value.colorHex : null,
        swatchImageId: option.kind === "COLOR" && value.swatchImageId && imageIds.has(value.swatchImageId) ? value.swatchImageId : null,
        sortOrder,
      })),
    ),
  });

  const labels = new Map(input.options.flatMap((option) => option.values.map((value) => [value.id, value.label] as const)));
  for (const [sortOrder, variant] of input.variants.entries()) {
    const data = {
      combinationKey: combinationKey(variant.valueIds),
      title: variant.valueIds.map((id) => labels.get(id)).join(" · "),
      sku: variant.sku,
      priceMinor: variant.priceMinor,
      compareAtPriceMinor: variant.compareAtPriceMinor,
      availability: variant.availability,
      isActive: variant.isActive,
      sortOrder,
    };
    if (existingIds.has(variant.id)) await tx.productVariant.update({ where: { id: variant.id }, data });
    else await tx.productVariant.create({ data: { id: variant.id, productId, ...data } });
  }
  await tx.productVariantValue.createMany({
    data: input.variants.flatMap((variant) =>
      variant.valueIds.map((valueId, index) => ({ variantId: variant.id, optionId: input.options[index].id, valueId, productId })),
    ),
  });
  await tx.productVariantImage.deleteMany({ where: { productId } });
  await tx.productVariantImage.createMany({
    data: input.variants.flatMap((variant) =>
      [...new Set(variant.imageIds)].filter((id) => imageIds.has(id)).map((imageId) => ({ variantId: variant.id, imageId, productId })),
    ),
  });
  await tx.product.update({ where: { id: productId }, data: { hasVariants: true } });
  await applyStock(tx, input, context);
}

export { saveVariantConfiguration, VariantConfigurationError };
