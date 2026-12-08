"use server";

import { hash, verify } from "@node-rs/argon2";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/db/prisma";
import { getServerEnv } from "@/lib/env/server";
import {
  encryptAdminSession,
  getSessionCookieName,
  SESSION_TTL_SECONDS,
} from "@/modules/auth/session-token";
import { loginSchema } from "@/modules/auth/validation";
import { clientIpFromHeaders, securityKey } from "@/modules/security/request-security";

const THROTTLE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const genericLoginError = "No pudimos iniciar sesión con esos datos.";
let dummyPasswordHash: Promise<string> | undefined;

type LoginState = { error?: string };

function getDummyPasswordHash() {
  dummyPasswordHash ??= hash("timing-only-password-not-a-credential");
  return dummyPasswordHash;
}

async function recordFailedAttempt(keyHash: string) {
  const now = new Date();
  const windowCutoff = new Date(now.getTime() - THROTTLE_WINDOW_MS);
  const blockedUntil = new Date(now.getTime() + THROTTLE_WINDOW_MS);

  await getPrisma().$executeRaw`
    INSERT INTO "auth_throttles" ("key_hash", "window_started_at", "attempt_count", "blocked_until", "updated_at")
    VALUES (${keyHash}, ${now}::timestamptz, 1, NULL, ${now}::timestamptz)
    ON CONFLICT ("key_hash") DO UPDATE SET
      "window_started_at" = CASE
        WHEN "auth_throttles"."window_started_at" < ${windowCutoff}::timestamptz THEN ${now}::timestamptz
        ELSE "auth_throttles"."window_started_at"
      END,
      "attempt_count" = CASE
        WHEN "auth_throttles"."window_started_at" < ${windowCutoff}::timestamptz THEN 1
        ELSE "auth_throttles"."attempt_count" + 1
      END,
      "blocked_until" = CASE
        WHEN "auth_throttles"."window_started_at" >= ${windowCutoff}::timestamptz
          AND "auth_throttles"."attempt_count" + 1 >= ${MAX_ATTEMPTS}
        THEN ${blockedUntil}::timestamptz
        ELSE NULL
      END,
      "updated_at" = ${now}::timestamptz
  `;
}

async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: genericLoginError };

  const env = getServerEnv();
  const requestHeaders = await headers();
  const ip = clientIpFromHeaders(requestHeaders);
  const keyHashes = [
    securityKey("auth-ip", ip, env.AUTH_SECRET),
    securityKey("auth-account", parsed.data.email, env.AUTH_SECRET),
  ];
  const prisma = getPrisma();
  const throttles = await prisma.authThrottle.findMany({ where: { keyHash: { in: keyHashes } } });

  if (throttles.some((throttle) => throttle.blockedUntil && throttle.blockedUntil > new Date())) {
    return { error: genericLoginError };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const passwordMatches = user
    ? await verify(user.passwordHash, parsed.data.password)
    : await verify(await getDummyPasswordHash(), parsed.data.password);

  if (!user || !user.isActive || !passwordMatches) {
    await Promise.all(keyHashes.map(recordFailedAttempt));
    return { error: genericLoginError };
  }

  await prisma.$transaction([
    prisma.authThrottle.deleteMany({ where: { keyHash: { in: keyHashes } } }),
    prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
    prisma.adminAuditEvent.create({ data: { actorUserId: user.id, targetUserId: user.id, action: "ADMIN_LOGIN" } }),
  ]);
  const token = await encryptAdminSession(
    {
      sub: user.id,
      email: user.email,
      passwordChangedAt: user.passwordChangedAt.toISOString(),
    },
    env.AUTH_SECRET,
  );
  const cookieStore = await cookies();
  cookieStore.set(getSessionCookieName(env.NODE_ENV), token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  redirect("/admin");
}

async function logoutAction() {
  const env = getServerEnv();
  const cookieStore = await cookies();
  cookieStore.delete(getSessionCookieName(env.NODE_ENV));
  redirect("/admin/login");
}

export { loginAction, logoutAction, type LoginState };
