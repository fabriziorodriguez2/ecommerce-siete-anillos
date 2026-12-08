"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getServerEnv } from "@/lib/env/server";
import { logger } from "@/lib/logger";
import {
  AdminUserConflictError,
  CurrentPasswordError,
  changeOwnPassword,
  createAdminUser,
  resetAdminPassword,
  setAdminUserActive,
  updateAdminUser,
} from "@/modules/admin-users/service";
import { requireAdmin } from "@/modules/auth/server";
import { getSessionCookieName } from "@/modules/auth/session-token";

function userErrorCode(error: unknown) {
  if (error instanceof AdminUserConflictError) return "conflict";
  if (error instanceof CurrentPasswordError) return "current-password";
  if (error instanceof z.ZodError) return "invalid";
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return "email";
  return "unexpected";
}

async function runUserMutation(operation: string, mutation: (actorId: string) => Promise<unknown>) {
  const admin = await requireAdmin();
  try {
    await mutation(admin.id);
    logger.info(operation, { adminUserId: admin.id });
  } catch (error: unknown) {
    logger.error(`${operation}_failed`, { adminUserId: admin.id, errorCode: userErrorCode(error) });
    redirect(`/admin/usuarios?error=${userErrorCode(error)}`);
  }
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?success=1");
}

async function createAdminUserAction(formData: FormData) {
  return runUserMutation("admin_user_created", (actorId) => createAdminUser({
    name: formData.get("name"), email: formData.get("email"), password: formData.get("password"),
  }, actorId));
}

async function updateAdminUserAction(id: string, formData: FormData) {
  return runUserMutation("admin_user_updated", (actorId) => updateAdminUser({
    id, name: formData.get("name"), email: formData.get("email"),
  }, actorId));
}

async function setAdminUserActiveAction(id: string, isActive: boolean) {
  return runUserMutation("admin_user_status_changed", (actorId) => setAdminUserActive(id, isActive, actorId));
}

async function resetAdminPasswordAction(id: string, formData: FormData) {
  return runUserMutation("admin_password_reset", (actorId) => resetAdminPassword({ id, password: formData.get("password") }, actorId));
}

async function changeOwnPasswordAction(formData: FormData) {
  const admin = await requireAdmin();
  try {
    await changeOwnPassword({
      currentPassword: formData.get("currentPassword"), newPassword: formData.get("newPassword"),
    }, admin.id);
  } catch (error: unknown) {
    redirect(`/admin/usuarios?error=${userErrorCode(error)}#mi-clave`);
  }
  const cookieStore = await cookies();
  cookieStore.delete(getSessionCookieName(getServerEnv().NODE_ENV));
  redirect("/admin/login?passwordChanged=1");
}

export {
  changeOwnPasswordAction,
  createAdminUserAction,
  resetAdminPasswordAction,
  setAdminUserActiveAction,
  updateAdminUserAction,
};
