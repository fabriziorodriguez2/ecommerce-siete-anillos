import "dotenv/config";

import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { z } from "zod";

import { cloudinaryEnvSchema } from "../src/integrations/cloudinary/env";

/**
 * Verifica credenciales de Cloudinary sin imprimirlas.
 * - Por defecto: ping autenticado del Admin API (no crea ni borra nada).
 * - Con `--upload`: además sube una imagen de 1×1 px a `siete-anillos/healthcheck`, confirma la
 *   respuesta y la elimina. Prueba los permisos que usa la tienda (upload firmado y destroy).
 */

// PNG transparente de 1×1 px.
const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

class CheckError extends Error {
  constructor(readonly step: string, readonly httpCode?: number) {
    super(step);
  }
}

function log(level: "info" | "error", event: string, extra: Record<string, string | number> = {}) {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...extra });
  if (level === "error") console.error(line);
  else console.info(line);
}

function httpCodeOf(error: unknown) {
  if (typeof error !== "object" || error === null) return undefined;
  const nested = "error" in error && typeof error.error === "object" && error.error !== null ? error.error : error;
  return "http_code" in nested && typeof nested.http_code === "number" ? nested.http_code : undefined;
}

async function uploadAndDestroy() {
  let uploaded: UploadApiResponse;
  try {
    uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { resource_type: "image", folder: "siete-anillos/healthcheck", tags: ["healthcheck"] },
          (error, result) => (error || !result ? reject(error ?? new Error("sin respuesta")) : resolve(result)),
        )
        .end(PIXEL_PNG);
    });
  } catch (error: unknown) {
    throw new CheckError("upload", httpCodeOf(error));
  }
  if (!uploaded.public_id || !uploaded.secure_url?.startsWith("https://res.cloudinary.com/")) {
    throw new CheckError("upload_metadata");
  }
  try {
    const result = await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: "image", invalidate: true });
    if (result.result !== "ok") throw new Error(String(result.result));
  } catch (error: unknown) {
    throw new CheckError("destroy", httpCodeOf(error));
  }
}

async function main() {
  const input = cloudinaryEnvSchema.parse(process.env);
  cloudinary.config({
    cloud_name: input.CLOUDINARY_CLOUD_NAME,
    api_key: input.CLOUDINARY_API_KEY,
    api_secret: input.CLOUDINARY_API_SECRET,
    secure: true,
  });

  try {
    const result: unknown = await cloudinary.api.ping();
    if (!result || typeof result !== "object" || (result as { status?: unknown }).status !== "ok") {
      throw new CheckError("ping");
    }
  } catch (error: unknown) {
    throw error instanceof CheckError ? error : new CheckError("ping", httpCodeOf(error));
  }
  log("info", "cloudinary_ping_ok");

  if (process.argv.includes("--upload")) {
    await uploadAndDestroy();
    log("info", "cloudinary_upload_destroy_ok");
  }
  log("info", "cloudinary_check_completed", { status: "ok" });
}

main().catch((error: unknown) => {
  if (error instanceof z.ZodError) {
    log("error", "cloudinary_check_failed", {
      reason: "invalid_environment",
      fields: error.issues.map((issue) => issue.path.join(".")).join(","),
    });
  } else if (error instanceof CheckError) {
    log("error", "cloudinary_check_failed", {
      reason: `${error.step}_failed`,
      ...(error.httpCode ? { httpCode: error.httpCode } : {}),
    });
  } else {
    log("error", "cloudinary_check_failed", { reason: "unexpected" });
  }
  process.exit(1);
});
