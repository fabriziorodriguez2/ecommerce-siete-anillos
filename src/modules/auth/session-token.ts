import { createHash } from "node:crypto";

import { EncryptJWT, jwtDecrypt } from "jose";
import { z } from "zod";

const SESSION_TTL_SECONDS = 60 * 60 * 8;

const sessionPayloadSchema = z.object({
  sub: z.string().uuid(),
  email: z.string().email(),
  passwordChangedAt: z.string().datetime(),
  iat: z.number().int(),
  exp: z.number().int(),
  jti: z.string().uuid(),
});

type AdminSessionPayload = z.infer<typeof sessionPayloadSchema>;

function getSessionCookieName(nodeEnv = process.env.NODE_ENV) {
  return nodeEnv === "production" ? "__Secure-siete_admin_session" : "siete_admin_session";
}

function sessionKey(secret: string) {
  if (secret.length < 32) throw new Error("AUTH_SECRET debe contener al menos 32 caracteres");
  return createHash("sha256").update(secret).digest();
}

async function encryptAdminSession(
  input: Pick<AdminSessionPayload, "sub" | "email" | "passwordChangedAt">,
  secret: string,
) {
  const now = Math.floor(Date.now() / 1000);
  return new EncryptJWT({ email: input.email, passwordChangedAt: input.passwordChangedAt })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setSubject(input.sub)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .setJti(crypto.randomUUID())
    .encrypt(sessionKey(secret));
}

async function decryptAdminSession(token: string, secret: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtDecrypt(token, sessionKey(secret), {
      keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"],
    });
    const parsed = sessionPayloadSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export {
  decryptAdminSession,
  encryptAdminSession,
  getSessionCookieName,
  SESSION_TTL_SECONDS,
  type AdminSessionPayload,
};
