"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { deleteCloudinaryImage } from "@/integrations/cloudinary/server";
import { isCloudinaryConfigured } from "@/lib/env/server";
import { logger } from "@/lib/logger";
import { getAdminProduct } from "@/modules/persistence/admin-queries";
import { requireAdmin } from "@/modules/auth/server";
import {
  CatalogConflictError,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  updateCategory,
  updateProduct,
  updateStoreSettings,
} from "@/modules/persistence/catalog-service";
import { adjustInventory, InsufficientStockError, ProductNotFoundError } from "@/modules/persistence/inventory-service";
import {
  cancelOrder,
  completeOrder,
  confirmOrder,
  InvalidOrderTransitionError,
  OrderStockError,
} from "@/modules/persistence/order-service";
import {
  addProductImages,
  moveProductImage,
  removeProductImage,
  setProductCoverImage,
} from "@/modules/persistence/product-image-service";
import { orderReasonSchema, slugFromName } from "@/modules/persistence/validation";

type PersistenceActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  productId?: string;
  productSlug?: string;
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
  return {
    categoryId: formData.get("categoryId"),
    name,
    // Si el slug queda vacío se deriva del nombre; el servidor lo valida igual que uno manual.
    slug: stringField(formData, "slug") || slugFromName(name),
    description: formData.get("description"),
    material: formData.get("material"),
    priceMinor: priceInputToMinor(formData.get("price")),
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
  priceMinor: "precio",
  status: "estado",
  initialStock: "stock inicial",
  creationKey: "identificador del alta",
};

function persistenceError(error: unknown): Pick<PersistenceActionState, "error" | "fieldErrors"> {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? "form");
      fieldErrors[field] ??= `Revisá ${productFieldLabels[field] ?? "este campo"}.`;
    }
    return { error: "Hay datos que necesitan corrección.", fieldErrors };
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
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
  await requireAdmin();
  try {
    const product = await updateProduct(id, productInputFromForm(formData));
    revalidateCatalog(product.slug);
  } catch (error: unknown) {
    return persistenceError(error);
  }
  revalidatePath("/admin/productos");
  revalidatePath(`/admin/productos/${id}`);
  redirect("/admin/productos");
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
      },
      admin.id,
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) return { error: "Revisá el número y el texto introductorio." };
    return { error: "No se pudo guardar la configuración." };
  }
  revalidatePath("/admin/configuracion");
  return {};
}

function categoryInputFromForm(formData: FormData, fallbackSortOrder = 0) {
  return {
    name: formData.get("name"),
    slug: formData.get("slug"),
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

async function adjustInventoryAction(formData: FormData) {
  const admin = await requireAdmin();
  const rawDelta = formData.get("quantityDelta");
  try {
    await adjustInventory(
      {
        productId: formData.get("productId"),
        quantityDelta: typeof rawDelta === "string" ? Number(rawDelta) : Number.NaN,
        reason: formData.get("reason"),
        idempotencyKey: formData.get("idempotencyKey"),
      },
      admin.id,
    );
  } catch (error: unknown) {
    const code = error instanceof InsufficientStockError
      ? "stock"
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
    const code = error instanceof OrderStockError ? "stock" : error instanceof InvalidOrderTransitionError ? "transition" : "unexpected";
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
  deleteProductAction,
  moveProductImageAction,
  removeProductImageAction,
  setProductCoverImageAction,
  updateCategoryAction,
  updateProductAction,
  updateStoreSettingsAction,
  uploadProductImageAction,
  type PersistenceActionState,
};
