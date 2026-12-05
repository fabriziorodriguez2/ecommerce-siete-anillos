import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/db/prisma";
import { getServerEnv } from "@/lib/env/server";
import { authorizeAdminSession } from "@/modules/auth/authorization";
import { decryptAdminSession, getSessionCookieName } from "@/modules/auth/session-token";

const getCurrentAdmin = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;

  const payload = await decryptAdminSession(token, getServerEnv().AUTH_SECRET);
  if (!payload) return null;

  const user = await getPrisma().user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true, isActive: true, passwordChangedAt: true },
  });

  return authorizeAdminSession(payload, user);
});

async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export { getCurrentAdmin, requireAdmin };
