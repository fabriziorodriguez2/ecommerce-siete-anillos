import "server-only";

import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import {
  deleteCloudinaryImage,
  uploadProductImage,
  type UploadedProductImage,
} from "@/integrations/cloudinary/server";
import { productImageInputSchema } from "@/modules/persistence/validation";

type MediaPort = {
  upload(file: unknown, productId: string): Promise<UploadedProductImage>;
  remove(publicId: string): Promise<void>;
};

const cloudinaryMedia: MediaPort = { upload: uploadProductImage, remove: deleteCloudinaryImage };

async function addProductImages(
  productId: string,
  files: unknown[],
  altText: string,
  media: MediaPort = cloudinaryMedia,
) {
  const prisma = getPrisma();
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) throw new Error("El producto no existe.");
  if (files.length !== 1) throw new Error("Seleccioná una imagen por carga.");

  const last = await prisma.productImage.aggregate({ where: { productId }, _max: { sortOrder: true } });
  const uploaded: UploadedProductImage[] = [];
  try {
    for (const file of files) uploaded.push(await media.upload(file, productId));
    return await prisma.$transaction(
      uploaded.map((image, index) =>
        prisma.productImage.create({
          data: productImageInputSchema.parse({
            productId,
            ...image,
            altText,
            sortOrder: (last._max.sortOrder ?? -1) + index + 1,
          }),
        }),
      ),
    );
  } catch (error: unknown) {
    await Promise.allSettled(uploaded.map((image) => media.remove(image.cloudinaryPublicId)));
    throw error;
  }
}

async function removeProductImage(id: string, media: MediaPort = cloudinaryMedia) {
  const prisma = getPrisma();
  const image = await prisma.productImage.delete({ where: { id } });
  try {
    await media.remove(image.cloudinaryPublicId);
  } catch {
    logger.error("cloudinary_image_cleanup_failed", { imageId: image.id, publicId: image.cloudinaryPublicId });
  }
  return image.productId;
}

async function moveProductImage(id: string, direction: "up" | "down") {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const image = await tx.productImage.findUnique({ where: { id } });
    if (!image) throw new Error("La imagen no existe.");
    const neighbor = await tx.productImage.findFirst({
      where: {
        productId: image.productId,
        sortOrder: direction === "up" ? { lt: image.sortOrder } : { gt: image.sortOrder },
      },
      orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
    });
    if (!neighbor) return image.productId;
    const maximum = await tx.productImage.aggregate({
      where: { productId: image.productId },
      _max: { sortOrder: true },
    });
    const temporary = (maximum._max.sortOrder ?? 0) + 1;
    await tx.productImage.update({ where: { id: image.id }, data: { sortOrder: temporary } });
    await tx.productImage.update({ where: { id: neighbor.id }, data: { sortOrder: image.sortOrder } });
    await tx.productImage.update({ where: { id: image.id }, data: { sortOrder: neighbor.sortOrder } });
    return image.productId;
  });
}

export { addProductImages, moveProductImage, removeProductImage, type MediaPort };
