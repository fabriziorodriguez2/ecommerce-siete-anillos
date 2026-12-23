"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { deleteCloudinaryImage } from "@/integrations/cloudinary/server";
import { isCloudinaryConfigured } from "@/lib/env/server";
import { logger } from "@/lib/logger";
import { getAdminProduct } from "@/modules/persistence/admin-queries";
import { decimalInputToMinor } from "@/modules/catalog";
import { requireAdmin } from "@/modules/auth/server";
import {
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
} from "@/modules/persistence/catalog-service";
import { adjustInventory, InsufficientStockError, ProductNotFoundError, VariantRequiredError } from "@/modules/persistence/inventory-service";
import {
  cancelOrder,
  completeOrder,
  confirmOrder,
  InvalidOrderTransitionError,
  OrderStockError,
  OrderVariantError,
} from "@/modules/persistence/order-service";
import {
  addProductImages,
  moveProductImage,
  removeProductImage,
  setProductCoverImage,
} from "@/modules/persistence/product-image-service";
import { VariantConfigurationError } from "@/modules/persistence/variant-service";
import { orderReasonSchema, slugFromName } from "@/modules/persistence/validation";

type PersistenceActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  productId?: string;
  productSlug?: string;
  saved?: boolean;
};

function priceInputToMinor(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value.trim().replace(",", ".") : "";
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw);
  if (!match) return "";
  const cents = (match[2] ?? "").padEnd(2, "0");
  return (BigInt(match[1]) * 100n + BigInt(cents || "0")).toString();
}

function stringField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function productInputFromForm(formData: FormData) {
  const name = stringField(formData, "name");
  const compareAt = stringField(formData, "compareAtPrice");
  return {
    categoryId: formData.get("categoryId"),
    name,
    // Si el slug queda vacío se deriva del nombre; el servidor lo valida igual que uno manual.
    slug: stringField(formData, "slug") || slugFromName(name),
    description: formData.get("description"),
    material: formData.get("material"),
    collectionId: formData.get("collectionId"),
    priceMinor: priceInputToMinor(formData.get("price")),
    // Un valor ilegible se envía tal cual para que la validación lo rechace en vez de ignorarlo.
    compareAtPriceMinor: compareAt ? decimalInputToMinor(compareAt) ?? "invalid" : null,
    inquiryEnabled: formData.get("inquiryEnabled") === "on",
    inquiryMessage: formData.get("inquiryMessage"),
    status: formData.get("status"),
    isFeatured: formData.get("featured") === "on",
  };
}

const productFieldLabels: Record<string, string> = {
  name: "nombre",
  slug: "slug",
  categoryId: "categoría",
  description: "descripción",
  material: "material",
  collectionId: "colección",
  priceMinor: "precio",
  compareAtPriceMinor: "precio anterior: debe ser mayor al precio actual",
  inquiryMessage: "mensaje de consulta",
  status: "estado",
  initialStock: "stock inicial",
  creationKey: "identificador del alta",
};

function persistenceError(error: unknown): Pick<PersistenceActionState, "error" | "fieldErrors"> {
  if (error instanceof VariantConfigurationError) return { error: error.message, fieldErrors: { variants: error.message } };
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? "form");
      if (field === "variants" || field === "options") {
        // Los mensajes propios ya son legibles; los genéricos de Zod no lo son para quien edita.
        const message = issue.code === "custom" || /^[A-ZÁÉÍÓÚ].*(característica|valor|Color|stock)/.test(issue.message)
          ? issue.message
          : "Revisá precios, stock y SKU de las combinaciones.";
        fieldErrors.variants ??= message;
        continue;
      }
      fieldErrors[field] ??= `Revisá ${productFieldLabels[field] ?? "este campo"}.`;
    }
    return { error: fieldErrors.variants ?? "Hay datos que necesitan corrección.", fieldErrors };
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
    if (JSON.stringify(error).includes("sku")) {
      const message = "Uno de los SKU ya se usa en otra variante. Cada SKU debe ser único.";
      return { error: message, fieldErrors: { variants: message } };
    }
    return { error: "Ya existe un producto con ese slug. Elegí otra URL.", fieldErrors: { slug: "Este slug ya está en uso." } };
  }
  return { error: "No se pudo guardar el producto. Intentá nuevamente; si continúa, revisá los registros del servidor." };
}

function revalidateCatalog(productSlug?: string, categorySlug?: string) {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/carrito");
  if (productSlug) revalidatePath(`/productos/${productSlug}`);
  if (categorySlug) revalidatePath(`/categorias/${categorySlug}`);
}

async function createProductAction(
  _state: PersistenceActionState,
  formData: FormData,
): Promise<PersistenceActionState> {
  const admin = await requireAdmin();
  const rawStock = stringField(formData, "initialStock");
  let productId: string;
  try {
    const product = await createProduct(
      {
        ...productInputFromForm(formData),
        creationKey: formData.get("creationKey"),
        initialStock: rawStock === "" ? 0 : Number(rawStock),
      },
      admin.id,
    );
    productId = product.id;
    revalidateCatalog(product.slug);
    logger.info("product_created", { productId, adminUserId: admin.id, status: product.status });
  } catch (error: unknown) {
    const details = persistenceError(error);
    logger.error("product_create_failed", {
      adminUserId: admin.id,
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorCode: typeof error === "object" && error !== null && "code" in error ? String(error.code) : undefined,
    });
    return details;
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/inventario");
  return {
    productId,
    productSlug: stringField(formData, "slug") || slugFromName(stringField(formData, "name")),
  };
}

async function updateProductAction(
  id: string,
  _state: PersistenceActionState,
  formData: FormData,
): Promise<PersistenceActionState> {
  const admin = await requireAdmin();
  try {
    const rawVariants = stringField(formData, "variants");
    const input = productInputFromForm(formData);
    const product = rawVariants
      ? await updateProductWithVariants(id, input, JSON.parse(rawVariants) as unknown, admin.id)
      : await updateProduct(id, input);
    revalidateCatalog(product.slug);
    logger.info("product_updated", { productId: id, adminUserId: admin.id, withVariants: Boolean(rawVariants) });
  } catch (error: unknown) {
    logger.error("product_update_failed", {
      productId: id,
      adminUserId: admin.id,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return persistenceError(error);
  }
  revalidatePath("/admin/productos");
  revalidatePath("/admin/inventario");
  revalidatePath(`/admin/productos/${id}`);
  // El sello distingue cada guardado: la ficha se vuelve a montar con el stock y las claves vigentes.
  redirect(`/admin/productos/${id}?saved=${Date.now()}`);
}

async function updateStoreSettingsAction(
  _state: PersistenceActionState,
  formData: FormData,
): Promise<PersistenceActionState> {
  const admin = await requireAdmin();
  try {
    await updateStoreSettings(
      {
        whatsappPhone: formData.get("whatsappPhone"),
        whatsappIntro: formData.get("whatsappIntro"),
        announcementEnabled: formData.get("announcementEnabled") === "on",
        announcementText: formData.get("announcementText"),
        announcementHref: formData.get("announcementHref"),
      },
      admin.id,
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      const announcement = error.issues.find((issue) => String(issue.path[0]).startsWith("announcement"));
      return { error: announcement ? `Anuncio: ${announcement.message}.` : "Revisá el número y el texto introductorio." };
    }
    return { error: "No se pudo guardar la configuración." };
  }
  revalidatePath("/", "layout");
  return { saved: true };
}

async function updateSizeGuideAction(_state: PersistenceActionState, formData: FormData): Promise<PersistenceActionState> {
  const admin = await requireAdmin();
  try {
    await updateSizeGuide(JSON.parse(stringField(formData, "guide")) as unknown, admin.id);
    logger.info("size_guide_updated", { adminUserId: admin.id });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) return { error: error.issues[0]?.message ?? "Revisá la tabla." };
    return { error: "No se pudo guardar la guía de talles." };
  }
  revalidatePath("/", "layout");
  return { saved: true };
}

async function saveCollectionAction(id: string | null, formData: FormData) {
  await requireAdmin();
  try {
    const input = categoryInputFromForm(formData);
    await (id ? updateCollection(z.string().uuid().parse(id), input) : createCollection(input));
  } catch (error: unknown) {
    redirect(`/admin/colecciones?error=${error instanceof z.ZodError ? "invalid" : "duplicate"}`);
  }
  revalidatePath("/", "layout");
  redirect("/admin/colecciones");
}

async function deleteCollectionAction(id: string) {
  await requireAdmin();
  try {
    await deleteCollection(z.string().uuid().parse(id));
  } catch {
    redirect("/admin/colecciones?error=delete");
  }
  revalidatePath("/", "layout");
  redirect("/admin/colecciones");
}

function categoryInputFromForm(formData: FormData, fallbackSortOrder = 0) {
  return {
    name: formData.get("name"),
    slug: stringField(formData, "slug") || slugFromName(stringField(formData, "name")).slice(0, 120),
    description: formData.get("description") || null,
    isActive: formData.get("isActive") === "on",
    sortOrder: Number(formData.get("sortOrder") ?? fallbackSortOrder),
  };
}

async function createCategoryAction(formData: FormData) {
  await requireAdmin();
  try {
    const category = await createCategory(categoryInputFromForm(formData));
    revalidateCatalog(undefined, category.slug);
  } catch (error: unknown) {
    const reason = error instanceof z.ZodError ? "invalid" : "duplicate";
    redirect(`/admin/categorias?error=${reason}`);
  }
  revalidatePath("/admin/categorias");
  redirect("/admin/categorias");
}

async function updateCategoryAction(id: string, sortOrder: number, formData: FormData) {
  await requireAdmin();
  try {
    const category = await updateCategory(id, categoryInputFromForm(formData, sortOrder));
    revalidateCatalog(undefined, category.slug);
  } catch (error: unknown) {
    const reason = error instanceof z.ZodError ? "invalid" : "duplicate";
    redirect(`/admin/categorias?error=${reason}`);
  }
  revalidatePath("/admin/categorias");
  redirect("/admin/categorias");
}

async function deleteProductAction(id: string) {
  await requireAdmin();
  try {
    const publicIds = await deleteProduct(z.string().uuid().parse(id));
    const cleanup = await Promise.allSettled(publicIds.map((publicId) => deleteCloudinaryImage(publicId)));
    cleanup.forEach((result, index) => {
      if (result.status === "rejected") {
        logger.error("cloudinary_product_cleanup_failed", { productId: id, publicId: publicIds[index] });
      }
    });
  } catch (error: unknown) {
    const reason = error instanceof CatalogConflictError ? "history" : "delete";
    redirect(`/admin/productos/${id}?error=${reason}`);
  }
  revalidatePath("/admin/productos");
  revalidateCatalog();
  redirect("/admin/productos");
}

async function deleteCategoryAction(id: string) {
  await requireAdmin();
  try {
    await deleteCategory(z.string().uuid().parse(id));
  } catch (error: unknown) {
    const reason = error instanceof CatalogConflictError ? "has-products" : "delete";
    redirect(`/admin/categorias?error=${reason}`);
  }
  revalidatePath("/admin/categorias");
  revalidateCatalog();
  redirect("/admin/categorias");
}

/** Sube una fotografía por llamada; el cliente encadena varias para respetar el límite de cuerpo. */
async function uploadProductImageAction(productId: string, formData: FormData): Promise<PersistenceActionState> {
  const admin = await requireAdmin();
  const id = z.string().uuid().safeParse(productId);
  if (!id.success) return { error: "Producto inválido." };
  if (!isCloudinaryConfigured()) return { error: "Cloudinary no está configurado en este entorno." };
  const file = formData.get("image");
  try {
    const product = await getAdminProduct(id.data);
    if (!product) return { error: "El producto no existe." };
    await addProductImages(id.data, [file], product.name);
    revalidateCatalog(product.slug);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) return { error: "Formato o tamaño no permitido: JPEG, PNG, WebP o AVIF de hasta 6 MB." };
    logger.error("product_image_upload_failed", { productId: id.data, adminUserId: admin.id });
    return { error: "No se pudo subir la imagen. Probá de nuevo." };
  }
  revalidatePath(`/admin/productos/${id.data}`);
  return {};
}

async function setProductCoverImageAction(imageId: string, productId: string) {
  await requireAdmin();
  try {
    await setProductCoverImage(z.string().uuid().parse(imageId));
  } catch {
    redirect(`/admin/productos/${productId}?error=image-cover`);
  }
  revalidatePath(`/admin/productos/${productId}`);
  revalidatePath("/admin/productos");
  revalidateCatalog();
}

async function removeProductImageAction(imageId: string, productId: string) {
  await requireAdmin();
  try {
    await removeProductImage(z.string().uuid().parse(imageId));
  } catch {
    redirect(`/admin/productos/${productId}?error=image-delete`);
  }
  revalidatePath(`/admin/productos/${productId}`);
  revalidateCatalog();
  redirect(`/admin/productos/${productId}`);
}

async function moveProductImageAction(imageId: string, productId: string, direction: "up" | "down") {
  await requireAdmin();
  await moveProductImage(z.string().uuid().parse(imageId), direction);
  revalidatePath(`/admin/productos/${productId}`);
  revalidateCatalog();
}

/** El selector de inventario envía "producto" o "producto:variante". */
function stockTargetFromForm(formData: FormData) {
  const [productId, variantId] = stringField(formData, "target").split(":");
  return { productId, variantId };
}

async function adjustInventoryAction(formData: FormData) {
  const admin = await requireAdmin();
  const rawDelta = formData.get("quantityDelta");
  try {
    await adjustInventory(
      {
        ...stockTargetFromForm(formData),
        quantityDelta: typeof rawDelta === "string" ? Number(rawDelta) : Number.NaN,
        reason: formData.get("reason"),
        idempotencyKey: formData.get("idempotencyKey"),
      },
      admin.id,
    );
  } catch (error: unknown) {
    const code = error instanceof InsufficientStockError
      ? "stock"
      : error instanceof VariantRequiredError
        ? "variant"
      : error instanceof ProductNotFoundError
        ? "missing"
        : error instanceof z.ZodError
          ? "invalid"
          : "unexpected";
    redirect(`/admin/inventario?error=${code}`);
  }
  revalidatePath("/admin/inventario");
  revalidatePath("/admin/productos");
  revalidateCatalog();
  redirect("/admin/inventario");
}

async function confirmOrderAction(orderId: string, formData: FormData) {
  const admin = await requireAdmin();
  try {
    const reason = orderReasonSchema.parse(formData.get("reason"));
    await confirmOrder(orderId, admin.id, reason);
  } catch (error: unknown) {
    const code = error instanceof OrderStockError ? "stock" : error instanceof OrderVariantError ? "variant" : error instanceof InvalidOrderTransitionError ? "transition" : "unexpected";
    redirect(`/admin/pedidos/${orderId}?error=${code}`);
  }
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin/inventario");
  revalidateCatalog();
  redirect(`/admin/pedidos/${orderId}`);
}

async function completeOrderAction(orderId: string, formData: FormData) {
  const admin = await requireAdmin();
  try {
    const reason = orderReasonSchema.parse(formData.get("reason"));
    await completeOrder(orderId, admin.id, reason);
  } catch (error: unknown) {
    const code = error instanceof InvalidOrderTransitionError ? "transition" : "unexpected";
    redirect(`/admin/pedidos/${orderId}?error=${code}`);
  }
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  redirect(`/admin/pedidos/${orderId}`);
}

async function cancelOrderAction(orderId: string, formData: FormData) {
  const admin = await requireAdmin();
  try {
    const reason = orderReasonSchema.parse(formData.get("reason"));
    await cancelOrder(orderId, admin.id, reason);
  } catch (error: unknown) {
    const code = error instanceof InvalidOrderTransitionError ? "transition" : "unexpected";
    redirect(`/admin/pedidos/${orderId}?error=${code}`);
  }
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin/inventario");
  revalidateCatalog();
  redirect(`/admin/pedidos/${orderId}`);
}

export {
  adjustInventoryAction,
  cancelOrderAction,
  completeOrderAction,
  confirmOrderAction,
  createCategoryAction,
  createProductAction,
  deleteCategoryAction,
  deleteCollectionAction,
  deleteProductAction,
  moveProductImageAction,
  removeProductImageAction,
  saveCollectionAction,
  setProductCoverImageAction,
  updateCategoryAction,
  updateProductAction,
  updateSizeGuideAction,
  updateStoreSettingsAction,
  uploadProductImageAction,
  type PersistenceActionState,
};
