CREATE TABLE "public_throttles" (
  "key_hash" VARCHAR(64) NOT NULL,
  "window_started_at" TIMESTAMPTZ(6) NOT NULL,
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  "blocked_until" TIMESTAMPTZ(6),
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "public_throttles_pkey" PRIMARY KEY ("key_hash"),
  CONSTRAINT "public_throttles_attempt_count_check" CHECK ("attempt_count" >= 0),
  CONSTRAINT "public_throttles_key_hash_check" CHECK ("key_hash" ~ '^[a-f0-9]{64}$')
);

CREATE INDEX "public_throttles_updated_at_idx" ON "public_throttles"("updated_at");
