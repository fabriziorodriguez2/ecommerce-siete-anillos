ALTER TABLE "orders"
  ADD COLUMN "customer_address" VARCHAR(240);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_customer_address_check"
  CHECK (
    "customer_address" IS NULL
    OR length(btrim("customer_address")) BETWEEN 5 AND 240
  );

INSERT INTO "store_settings" ("id", "whatsapp_phone", "whatsapp_intro", "updated_by", "updated_at")
SELECT
  1,
  '59897774665',
  'Hola, quiero consultar por estas piezas:',
  "id",
  CURRENT_TIMESTAMP
FROM "admin_users"
ORDER BY "created_at" ASC
LIMIT 1
ON CONFLICT ("id") DO UPDATE SET
  "whatsapp_phone" = EXCLUDED."whatsapp_phone",
  "whatsapp_intro" = EXCLUDED."whatsapp_intro",
  "updated_at" = CURRENT_TIMESTAMP;
