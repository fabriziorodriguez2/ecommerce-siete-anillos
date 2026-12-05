import "server-only";

import { v2 as cloudinary, type UploadApiErrorResponse, type UploadApiResponse } from "cloudinary";

import { getCloudinaryEnv } from "@/lib/env/server";
import { productImageFileSchema } from "@/modules/persistence/validation";

type UploadedProductImage = {
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: "jpg" | "jpeg" | "png" | "webp" | "avif";
};

function configureCloudinary() {
  const env = getCloudinaryEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function uploadProductImage(fileInput: unknown, productId: string): Promise<UploadedProductImage> {
  const file = productImageFileSchema.parse(fileInput);
  configureCloudinary();
  const buffer = Buffer.from(await file.arrayBuffer());

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        folder: `siete-anillos/products/${productId}`,
        allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
        transformation: [{ width: 2400, height: 2400, crop: "limit" }],
      },
      (error: UploadApiErrorResponse | undefined, uploaded: UploadApiResponse | undefined) => {
        if (error || !uploaded) {
          reject(new Error("Cloudinary rechazó la imagen"));
          return;
        }
        resolve(uploaded);
      },
    );
    stream.end(buffer);
  });

  if (!result.secure_url || !result.public_id || !result.width || !result.height) {
    throw new Error("Cloudinary devolvió metadata incompleta");
  }
  const format = result.format?.toLowerCase();
  if (!format || !["jpg", "jpeg", "png", "webp", "avif"].includes(format)) {
    throw new Error("Cloudinary devolvió un formato no permitido");
  }

  return {
    cloudinaryPublicId: result.public_id,
    secureUrl: result.secure_url,
    width: result.width,
    height: result.height,
    format: format as UploadedProductImage["format"],
  };
}

async function deleteCloudinaryImage(publicId: string) {
  configureCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary no pudo eliminar la imagen");
  }
}

export { deleteCloudinaryImage, uploadProductImage, type UploadedProductImage };
