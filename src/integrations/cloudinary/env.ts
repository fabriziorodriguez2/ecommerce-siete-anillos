import { z } from "zod";

// Sin "server-only": lo comparten la aplicación (vía src/lib/env/server.ts) y el script
// `npm run cloudinary:check`. Nunca importar desde componentes cliente.

const credential = z
  .string()
  .trim()
  .min(1)
  // Los valores de ejemplo de .env.example no cuentan como configuración real.
  .refine((value) => !value.startsWith("replace-with"), "Valor de ejemplo sin reemplazar");

const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: credential,
  CLOUDINARY_API_KEY: credential,
  CLOUDINARY_API_SECRET: credential,
});

type CloudinaryEnv = z.infer<typeof cloudinaryEnvSchema>;

export { cloudinaryEnvSchema, type CloudinaryEnv };
