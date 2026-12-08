import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email().max(320);
const passwordSchema = z.string().min(12, "Usá al menos 12 caracteres.").max(128);

const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: passwordSchema,
});

const updateAdminSchema = createAdminSchema.omit({ password: true }).extend({ id: z.string().uuid() });
const resetAdminPasswordSchema = z.object({ id: z.string().uuid(), password: passwordSchema });
const changeOwnPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export { changeOwnPasswordSchema, createAdminSchema, resetAdminPasswordSchema, updateAdminSchema };
