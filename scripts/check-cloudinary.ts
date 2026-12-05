import "dotenv/config";

import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";

const inputSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1),
  CLOUDINARY_API_KEY: z.string().trim().min(1),
  CLOUDINARY_API_SECRET: z.string().trim().min(1),
});

async function main() {
  const input = inputSchema.parse(process.env);
  cloudinary.config({
    cloud_name: input.CLOUDINARY_CLOUD_NAME,
    api_key: input.CLOUDINARY_API_KEY,
    api_secret: input.CLOUDINARY_API_SECRET,
    secure: true,
  });
  const result: unknown = await cloudinary.api.ping();
  if (!result || typeof result !== "object" || (result as { status?: unknown }).status !== "ok") {
    throw new Error("Cloudinary no respondió con estado ok");
  }
  console.info(JSON.stringify({ level: "info", event: "cloudinary_check_completed", status: "ok" }));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    level: "error",
    event: "cloudinary_check_failed",
    reason: error instanceof z.ZodError ? "invalid_environment" : "connection_failed",
  }));
  process.exit(1);
});
