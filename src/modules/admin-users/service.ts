import "server-only";

import { hash, verify } from "@node-rs/argon2";
import { Prisma } from "@/generated/prisma/client";

import { getPrisma } from "@/lib/db/prisma";
import {
  changeOwnPasswordSchema,
  createAdminSchema,
  resetAdminPasswordSchema,
  updateAdminSchema,
} from "@/modules/admin-users/validation";

class AdminUserConflictError extends Error {}
class CurrentPasswordError extends Error {}

const argonOptions = { algorithm: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 };

async function passwordHash(password: string) {
  return hash(password, argonOptions);
}

async function listAdminUsers() {
  return getPrisma().user.findMany({
    select: { id: true, name: true, email: true, isActive: true, createdAt: true, updatedAt: true, lastLoginAt: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

async function createAdminUser(input: unknown, actorUserId: string) {
  const data = createAdminSchema.parse(input);
  const hashed = await passwordHash(data.password);
  return getPrisma().$transaction(async (tx) => {
    const user = await tx.user.create({ data: { name: data.name, email: data.email, passwordHash: hashed } });
    await tx.adminAuditEvent.create({ data: { actorUserId, targetUserId: user.id, action: "ADMIN_USER_CREATED" } });
    return user;
  });
}

async function updateAdminUser(input: unknown, actorUserId: string) {
  const data = updateAdminSchema.parse(input);
  return getPrisma().$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id: data.id }, data: { name: data.name, email: data.email } });
    await tx.adminAuditEvent.create({ data: { actorUserId, targetUserId: user.id, action: "ADMIN_USER_UPDATED" } });
    return user;
  });
}

async function setAdminUserActive(id: string, isActive: boolean, actorUserId: string) {
  if (!isActive && id === actorUserId) throw new AdminUserConflictError("No podés desactivar tu propia cuenta.");
  return getPrisma().$transaction(async (tx) => {
    const target = await tx.user.findUnique({ where: { id }, select: { id: true, isActive: true } });
    if (!target) throw new AdminUserConflictError("El administrador no existe.");
    if (!isActive && target.isActive) {
      const activeCount = await tx.user.count({ where: { isActive: true } });
      if (activeCount <= 1) throw new AdminUserConflictError("Debe quedar al menos un administrador activo.");
    }
    const changedAt = new Date();
    const user = await tx.user.update({
      where: { id },
      data: { isActive, ...(isActive ? {} : { passwordChangedAt: changedAt }) },
    });
    await tx.adminAuditEvent.create({
      data: { actorUserId, targetUserId: id, action: isActive ? "ADMIN_USER_ACTIVATED" : "ADMIN_USER_DEACTIVATED" },
    });
    return user;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

async function resetAdminPassword(input: unknown, actorUserId: string) {
  const data = resetAdminPasswordSchema.parse(input);
  const hashed = await passwordHash(data.password);
  return getPrisma().$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: data.id },
      data: { passwordHash: hashed, passwordChangedAt: new Date() },
    });
    await tx.adminAuditEvent.create({ data: { actorUserId, targetUserId: user.id, action: "ADMIN_PASSWORD_RESET" } });
    return user;
  });
}

async function changeOwnPassword(input: unknown, actorUserId: string) {
  const data = changeOwnPasswordSchema.parse(input);
  const user = await getPrisma().user.findUniqueOrThrow({ where: { id: actorUserId } });
  if (!(await verify(user.passwordHash, data.currentPassword))) throw new CurrentPasswordError("La contraseña actual no coincide.");
  const hashed = await passwordHash(data.newPassword);
  await getPrisma().$transaction([
    getPrisma().user.update({ where: { id: actorUserId }, data: { passwordHash: hashed, passwordChangedAt: new Date() } }),
    getPrisma().adminAuditEvent.create({ data: { actorUserId, targetUserId: actorUserId, action: "ADMIN_PASSWORD_CHANGED" } }),
  ]);
}

export {
  AdminUserConflictError,
  CurrentPasswordError,
  changeOwnPassword,
  createAdminUser,
  listAdminUsers,
  resetAdminPassword,
  setAdminUserActive,
  updateAdminUser,
};
