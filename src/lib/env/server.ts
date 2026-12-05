import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgresql://"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET debe contener al menos 32 caracteres"),
  SITE_URL: z.string().url(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1),
  CLOUDINARY_API_KEY: z.string().trim().min(1),
  CLOUDINARY_API_SECRET: z.string().trim().min(1),
});

type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | undefined;
let cachedCloudinaryEnv: z.infer<typeof cloudinaryEnvSchema> | undefined;

function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Variables de entorno inválidas: ${z.prettifyError(parsed.error)}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

function getCloudinaryEnv() {
  if (cachedCloudinaryEnv) return cachedCloudinaryEnv;
  const parsed = cloudinaryEnvSchema.safeParse(process.env);
  if (!parsed.success) throw new Error("Cloudinary no está configurado en este entorno");
  cachedCloudinaryEnv = parsed.data;
  return cachedCloudinaryEnv;
}

function isCloudinaryConfigured() {
  return cloudinaryEnvSchema.safeParse(process.env).success;
}

export { cloudinaryEnvSchema, getCloudinaryEnv, getServerEnv, isCloudinaryConfigured, serverEnvSchema };
