ALTER TABLE "orders"
  ADD COLUMN "customer_name" VARCHAR(100),
  ADD COLUMN "customer_phone" VARCHAR(20),
  ADD COLUMN "request_key_hash" CHAR(64),
  ADD COLUMN "request_fingerprint" CHAR(64),
  ADD COLUMN "whatsapp_intro_snapshot" VARCHAR(500);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_customer_name_check"
    CHECK ("customer_name" IS NULL OR length(btrim("customer_name")) BETWEEN 2 AND 100),
  ADD CONSTRAINT "orders_customer_phone_check"
    CHECK ("customer_phone" IS NULL OR "customer_phone" ~ '^[0-9]{8,15}$'),
  ADD CONSTRAINT "orders_request_key_hash_check"
    CHECK ("request_key_hash" IS NULL OR "request_key_hash" ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT "orders_request_fingerprint_check"
    CHECK ("request_fingerprint" IS NULL OR "request_fingerprint" ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT "orders_whatsapp_intro_snapshot_check"
    CHECK ("whatsapp_intro_snapshot" IS NULL OR length(btrim("whatsapp_intro_snapshot")) BETWEEN 1 AND 500);

CREATE UNIQUE INDEX "orders_request_key_hash_key" ON "orders"("request_key_hash");
CREATE INDEX "orders_customer_phone_created_at_idx" ON "orders"("customer_phone", "created_at" DESC);
