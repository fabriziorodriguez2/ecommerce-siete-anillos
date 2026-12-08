import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(1).max(256),
});

const seedAdminSchema = z.object({
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email().max(320),
  SEED_ADMIN_NAME: z.string().trim().min(2).max(120),
  SEED_ADMIN_PASSWORD: z.string().min(12).max(256),
});

export { loginSchema, seedAdminSchema };
