"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { deleteCloudinaryImage } from "@/integrations/cloudinary/server";
import { logger } from "@/lib/logger";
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
import { addProductImages, moveProductImage, removeProductImage } from "@/modules/persistence/product-image-service";
import { orderReasonSchema } from "@/modules/persistence/validation";

type PersistenceActionState = { error?: string };

function priceInputToMinor(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value.trim().replace(",", ".") : "";
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw);
  if (!match) return "";
  const cents = (match[2] ?? "").padEnd(2, "0");
  return (BigInt(match[1]) * 100n + BigInt(cents || "0")).toString();
}

function productInputFromForm(formData: FormData) {
  return {
    categoryId: formData.get("categoryId"),
    sku: formData.get("sku"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    material: formData.get("material"),
    priceMinor: priceInputToMinor(formData.get("price")),
    status: formData.get("status"),
    isFeatured: formData.get("featured") === "on",
  };
}

function persistenceError(error: unknown) {
  if (error instanceof z.ZodError) return "Revisá los campos marcados y volvé a intentar.";
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
    return "El SKU o el slug ya están en uso.";
  }
  return "No se pudo guardar el producto.";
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
  await requireAdmin();
  let productId: string;
  try {
    const product = await createProduct(productInputFromForm(formData));
    productId = product.id;
    revalidateCatalog(product.slug);
  } catch (error: unknown) {
    return { error: persistenceError(error) };
  }
  revalidatePath("/admin/productos");
  redirect(`/admin/productos/${productId}`);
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
    return { error: persistenceError(error) };
  }
  revalidatePath("/admin/productos");
  revalidatePath(`/admin/productos/${id}`);
  redirect(`/admin/productos/${id}`);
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

async function addProductImagesAction(productId: string, productName: string, formData: FormData) {
  await requireAdmin();
  const files = formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
  try {
    await addProductImages(z.string().uuid().parse(productId), files, productName);
  } catch {
    redirect(`/admin/productos/${productId}?error=image-upload`);
  }
  revalidatePath(`/admin/productos/${productId}`);
  revalidateCatalog();
  redirect(`/admin/productos/${productId}`);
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
  addProductImagesAction,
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
  updateCategoryAction,
  updateProductAction,
  updateStoreSettingsAction,
  type PersistenceActionState,
};
