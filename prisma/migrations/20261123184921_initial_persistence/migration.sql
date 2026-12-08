-- CreateEnum
CREATE TYPE "product_status" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('AWAITING_CONTACT', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "inventory_movement_type" AS ENUM ('OPENING_BALANCE', 'MANUAL_ADJUSTMENT', 'ORDER_CONFIRMATION', 'ORDER_CANCELLATION');

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "password_changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_throttles" (
    "key_hash" VARCHAR(64) NOT NULL,
    "window_started_at" TIMESTAMPTZ(6) NOT NULL,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "blocked_until" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "auth_throttles_pkey" PRIMARY KEY ("key_hash")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "sku" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "price_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'UYU',
    "stock_on_hand" INTEGER NOT NULL DEFAULT 0,
    "status" "product_status" NOT NULL DEFAULT 'DRAFT',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_images" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "cloudinary_public_id" VARCHAR(255) NOT NULL,
    "secure_url" TEXT NOT NULL,
    "alt_text" VARCHAR(240) NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "format" VARCHAR(20) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "public_number" VARCHAR(24) NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'AWAITING_CONTACT',
    "currency" CHAR(3) NOT NULL DEFAULT 'UYU',
    "subtotal_minor" BIGINT NOT NULL,
    "whatsapp_phone_snapshot" VARCHAR(20) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "sku_snapshot" VARCHAR(64) NOT NULL,
    "name_snapshot" VARCHAR(160) NOT NULL,
    "unit_price_minor" BIGINT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "line_total_minor" BIGINT NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_movements" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "order_id" UUID,
    "admin_user_id" UUID,
    "type" "inventory_movement_type" NOT NULL,
    "quantity_delta" INTEGER NOT NULL,
    "balance_after" INTEGER NOT NULL,
    "reason" VARCHAR(500),
    "idempotency_key" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "from_status" "order_status",
    "to_status" "order_status" NOT NULL,
    "admin_user_id" UUID,
    "reason" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_settings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "whatsapp_phone" VARCHAR(20) NOT NULL,
    "whatsapp_intro" VARCHAR(500) NOT NULL,
    "updated_by" UUID NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id")
);

-- Domain constraints that Prisma's schema language cannot currently express.
ALTER TABLE "admin_users"
  ADD CONSTRAINT "admin_users_email_normalized_check"
  CHECK ("email" = lower(btrim("email")));

ALTER TABLE "auth_throttles"
  ADD CONSTRAINT "auth_throttles_attempt_count_check"
  CHECK ("attempt_count" >= 0);

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_slug_format_check"
  CHECK ("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  ADD CONSTRAINT "categories_sort_order_check"
  CHECK ("sort_order" >= 0);

ALTER TABLE "products"
  ADD CONSTRAINT "products_sku_normalized_check"
  CHECK ("sku" = upper(btrim("sku"))),
  ADD CONSTRAINT "products_slug_format_check"
  CHECK ("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  ADD CONSTRAINT "products_price_minor_check"
  CHECK ("price_minor" >= 0),
  ADD CONSTRAINT "products_currency_check"
  CHECK ("currency" = 'UYU'),
  ADD CONSTRAINT "products_stock_on_hand_check"
  CHECK ("stock_on_hand" >= 0);

ALTER TABLE "product_images"
  ADD CONSTRAINT "product_images_dimensions_check"
  CHECK ("width" > 0 AND "height" > 0),
  ADD CONSTRAINT "product_images_sort_order_check"
  CHECK ("sort_order" >= 0),
  ADD CONSTRAINT "product_images_format_check"
  CHECK ("format" IN ('jpg', 'jpeg', 'png', 'webp', 'avif'));

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_subtotal_minor_check"
  CHECK ("subtotal_minor" >= 0),
  ADD CONSTRAINT "orders_currency_check"
  CHECK ("currency" = 'UYU'),
  ADD CONSTRAINT "orders_whatsapp_phone_check"
  CHECK ("whatsapp_phone_snapshot" ~ '^[0-9]{8,15}$'),
  ADD CONSTRAINT "orders_status_timestamps_check"
  CHECK (
    ("status" = 'AWAITING_CONTACT' AND "confirmed_at" IS NULL AND "completed_at" IS NULL AND "cancelled_at" IS NULL)
    OR ("status" = 'CONFIRMED' AND "confirmed_at" IS NOT NULL AND "completed_at" IS NULL AND "cancelled_at" IS NULL)
    OR ("status" = 'COMPLETED' AND "confirmed_at" IS NOT NULL AND "completed_at" IS NOT NULL AND "cancelled_at" IS NULL)
    OR ("status" = 'CANCELLED' AND "completed_at" IS NULL AND "cancelled_at" IS NOT NULL)
  );

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_unit_price_minor_check"
  CHECK ("unit_price_minor" >= 0),
  ADD CONSTRAINT "order_items_quantity_check"
  CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_line_total_minor_check"
  CHECK ("line_total_minor" >= 0 AND "line_total_minor" = "unit_price_minor" * "quantity");

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_quantity_delta_check"
  CHECK ("quantity_delta" <> 0),
  ADD CONSTRAINT "inventory_movements_balance_after_check"
  CHECK ("balance_after" >= 0),
  ADD CONSTRAINT "inventory_movements_manual_reason_check"
  CHECK ("type" <> 'MANUAL_ADJUSTMENT' OR length(btrim("reason")) > 0),
  ADD CONSTRAINT "inventory_movements_order_reference_check"
  CHECK (
    "type" NOT IN ('ORDER_CONFIRMATION', 'ORDER_CANCELLATION')
    OR "order_id" IS NOT NULL
  );

ALTER TABLE "order_status_history"
  ADD CONSTRAINT "order_status_history_transition_check"
  CHECK ("from_status" IS NULL OR "from_status" <> "to_status");

ALTER TABLE "store_settings"
  ADD CONSTRAINT "store_settings_singleton_check"
  CHECK ("id" = 1),
  ADD CONSTRAINT "store_settings_whatsapp_phone_check"
  CHECK ("whatsapp_phone" ~ '^[0-9]{8,15}$');

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "auth_throttles_updated_at_idx" ON "auth_throttles"("updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_is_active_sort_order_idx" ON "categories"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_status_category_id_created_at_idx" ON "products"("status", "category_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "products_is_featured_status_idx" ON "products"("is_featured", "status");

-- CreateIndex
CREATE UNIQUE INDEX "product_images_cloudinary_public_id_key" ON "product_images"("cloudinary_public_id");

-- CreateIndex
CREATE INDEX "product_images_product_id_idx" ON "product_images"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_images_product_id_sort_order_key" ON "product_images"("product_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "orders_public_number_key" ON "orders"("public_number");

-- CreateIndex
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_order_id_product_id_key" ON "order_items"("order_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_movements_idempotency_key_key" ON "inventory_movements"("idempotency_key");

-- CreateIndex
CREATE INDEX "inventory_movements_product_id_created_at_idx" ON "inventory_movements"("product_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "inventory_movements_order_id_type_idx" ON "inventory_movements"("order_id", "type");

-- CreateIndex
CREATE INDEX "order_status_history_order_id_created_at_idx" ON "order_status_history"("order_id", "created_at");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
