import "server-only";

import { getPrisma } from "@/lib/db/prisma";

const PUBLIC_ORDER_WINDOW_MS = 15 * 60 * 1000;
const PUBLIC_ORDER_MAX_ATTEMPTS = 10;

class PublicRateLimitError extends Error {}

type ThrottleRow = { attempt_count: number; blocked_until: Date | null };

async function consumePublicOrderRateLimit(keyHash: string, now = new Date()) {
  const windowCutoff = new Date(now.getTime() - PUBLIC_ORDER_WINDOW_MS);
  const blockedUntil = new Date(now.getTime() + PUBLIC_ORDER_WINDOW_MS);
  const rows = await getPrisma().$queryRaw<ThrottleRow[]>`
    INSERT INTO "public_throttles" ("key_hash", "window_started_at", "attempt_count", "blocked_until", "updated_at")
    VALUES (${keyHash}, ${now}::timestamptz, 1, NULL, ${now}::timestamptz)
    ON CONFLICT ("key_hash") DO UPDATE SET
      "window_started_at" = CASE
        WHEN "public_throttles"."window_started_at" < ${windowCutoff}::timestamptz THEN ${now}::timestamptz
        ELSE "public_throttles"."window_started_at"
      END,
      "attempt_count" = CASE
        WHEN "public_throttles"."window_started_at" < ${windowCutoff}::timestamptz THEN 1
        ELSE "public_throttles"."attempt_count" + 1
      END,
      "blocked_until" = CASE
        WHEN "public_throttles"."blocked_until" > ${now}::timestamptz THEN "public_throttles"."blocked_until"
        WHEN "public_throttles"."window_started_at" < ${windowCutoff}::timestamptz THEN NULL
        WHEN "public_throttles"."attempt_count" + 1 > ${PUBLIC_ORDER_MAX_ATTEMPTS} THEN ${blockedUntil}::timestamptz
        ELSE NULL
      END,
      "updated_at" = ${now}::timestamptz
    RETURNING "attempt_count", "blocked_until"
  `;
  const row = rows[0];
  if (!row || row.attempt_count > PUBLIC_ORDER_MAX_ATTEMPTS || (row.blocked_until && row.blocked_until > now)) {
    throw new PublicRateLimitError("Demasiados intentos. Esperá unos minutos antes de volver a intentar.");
  }
}

export {
  consumePublicOrderRateLimit,
  PUBLIC_ORDER_MAX_ATTEMPTS,
  PUBLIC_ORDER_WINDOW_MS,
  PublicRateLimitError,
};
