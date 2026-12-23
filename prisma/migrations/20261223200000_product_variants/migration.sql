-- Variantes de producto, colecciones, guía de talles y barra de anuncios.
-- Migración de expansión: sólo agrega estructuras y columnas opcionales o con valor por defecto.
-- No modifica filas existentes: todos los productos siguen siendo simples (has_variants = false).

-- CreateEnum
CREATE TYPE "product_option_kind" AS ENUM ('RING_SIZE', 'LENGTH', 'COLOR', 'CUSTOM');

-- CreateEnum
CREATE TYPE "variant_availability" AS ENUM ('STOCK', 'ON_REQUEST');

-- AlterEnum
ALTER TYPE "inventory_movement_type" ADD VALUE 'STOCK_TRANSFER';

-- DropIndex
DROP INDEX "order_items_order_id_product_id_key";

-- AlterTable
ALTER TABLE "inventory_movements" ADD COLUMN     "variant_id" UUID;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "options_snapshot" JSONB,
ADD COLUMN     "variant_id" UUID;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "collection_id" UUID,
ADD COLUMN     "compare_at_price_minor" BIGINT,
ADD COLUMN     "has_variants" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "inquiry_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "inquiry_message" VARCHAR(300);

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "announcement_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "announcement_href" VARCHAR(300),
ADD COLUMN     "announcement_text" VARCHAR(160);

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_options" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "kind" "product_option_kind" NOT NULL DEFAULT 'CUSTOM',
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "product_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_option_values" (
    "id" UUID NOT NULL,
    "option_id" UUID NOT NULL,
    "label" VARCHAR(60) NOT NULL,
    "color_hex" CHAR(7),
    "swatch_image_id" UUID,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "product_option_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "combination_key" VARCHAR(200) NOT NULL,
    "title" VARCHAR(320) NOT NULL,
    "sku" VARCHAR(64),
    "price_minor" BIGINT NOT NULL,
    "compare_at_price_minor" BIGINT,
    "stock_on_hand" INTEGER NOT NULL DEFAULT 0,
    "availability" "variant_availability" NOT NULL DEFAULT 'STOCK',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variant_values" (
    "variant_id" UUID NOT NULL,
    "option_id" UUID NOT NULL,
    "value_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,

    CONSTRAINT "product_variant_values_pkey" PRIMARY KEY ("variant_id","option_id")
);

-- CreateTable
CREATE TABLE "product_variant_images" (
    "variant_id" UUID NOT NULL,
    "image_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,

    CONSTRAINT "product_variant_images_pkey" PRIMARY KEY ("variant_id","image_id")
);

-- CreateTable
CREATE TABLE "size_guide_settings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "system_name" VARCHAR(120),
    "notes" VARCHAR(500),
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "updated_by" UUID NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "size_guide_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ring_size_equivalences" (
    "id" UUID NOT NULL,
    "size_label" VARCHAR(20) NOT NULL,
    "diameter_hundredths" INTEGER NOT NULL,
    "circumference_hundredths" INTEGER NOT NULL,

    CONSTRAINT "ring_size_equivalences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX "collections_is_active_sort_order_idx" ON "collections"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "product_options_product_id_name_key" ON "product_options"("product_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "product_options_id_product_id_key" ON "product_options"("id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_option_values_option_id_label_key" ON "product_option_values"("option_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "product_option_values_id_option_id_key" ON "product_option_values"("id", "option_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_sku_key" ON "product_variants"("sku");

-- CreateIndex
CREATE INDEX "product_variants_product_id_is_active_sort_order_idx" ON "product_variants"("product_id", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_product_id_combination_key_key" ON "product_variants"("product_id", "combination_key");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_id_product_id_key" ON "product_variants"("id", "product_id");

-- CreateIndex
CREATE INDEX "product_variant_values_value_id_idx" ON "product_variant_values"("value_id");

-- CreateIndex
CREATE INDEX "product_variant_images_image_id_idx" ON "product_variant_images"("image_id");

-- CreateIndex
CREATE UNIQUE INDEX "ring_size_equivalences_size_label_key" ON "ring_size_equivalences"("size_label");

-- CreateIndex
CREATE UNIQUE INDEX "ring_size_equivalences_circumference_hundredths_key" ON "ring_size_equivalences"("circumference_hundredths");

-- CreateIndex
CREATE INDEX "inventory_movements_variant_id_created_at_idx" ON "inventory_movements"("variant_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "order_items_order_id_variant_id_key" ON "order_items"("order_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_images_id_product_id_key" ON "product_images"("id", "product_id");

-- CreateIndex
CREATE INDEX "products_collection_id_status_idx" ON "products"("collection_id", "status");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_options" ADD CONSTRAINT "product_options_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_option_values" ADD CONSTRAINT "product_option_values_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "product_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_option_values" ADD CONSTRAINT "product_option_values_swatch_image_id_fkey" FOREIGN KEY ("swatch_image_id") REFERENCES "product_images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_values" ADD CONSTRAINT "product_variant_values_variant_id_product_id_fkey" FOREIGN KEY ("variant_id", "product_id") REFERENCES "product_variants"("id", "product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_values" ADD CONSTRAINT "product_variant_values_option_id_product_id_fkey" FOREIGN KEY ("option_id", "product_id") REFERENCES "product_options"("id", "product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_values" ADD CONSTRAINT "product_variant_values_value_id_option_id_fkey" FOREIGN KEY ("value_id", "option_id") REFERENCES "product_option_values"("id", "option_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_images" ADD CONSTRAINT "product_variant_images_variant_id_product_id_fkey" FOREIGN KEY ("variant_id", "product_id") REFERENCES "product_variants"("id", "product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_images" ADD CONSTRAINT "product_variant_images_image_id_product_id_fkey" FOREIGN KEY ("image_id", "product_id") REFERENCES "product_images"("id", "product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_product_id_fkey" FOREIGN KEY ("variant_id", "product_id") REFERENCES "product_variants"("id", "product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_variant_id_product_id_fkey" FOREIGN KEY ("variant_id", "product_id") REFERENCES "product_variants"("id", "product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "size_guide_settings" ADD CONSTRAINT "size_guide_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Una línea por producto simple y una por variante dentro de cada pedido.
-- (order_id, variant_id) no cubre variant_id NULL: este índice conserva la garantía original.
CREATE UNIQUE INDEX "order_items_order_id_simple_product_key"
  ON "order_items"("order_id", "product_id") WHERE "variant_id" IS NULL;

-- Reglas de dominio que Prisma no puede expresar.
ALTER TABLE "collections"
  ADD CONSTRAINT "collections_slug_format_check" CHECK ("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  ADD CONSTRAINT "collections_sort_order_check" CHECK ("sort_order" >= 0);

ALTER TABLE "products"
  ADD CONSTRAINT "products_compare_at_price_minor_check"
    CHECK ("compare_at_price_minor" IS NULL OR "compare_at_price_minor" > "price_minor");

ALTER TABLE "product_options"
  ADD CONSTRAINT "product_options_name_check" CHECK (length(btrim("name")) > 0),
  ADD CONSTRAINT "product_options_sort_order_check" CHECK ("sort_order" >= 0);

ALTER TABLE "product_option_values"
  ADD CONSTRAINT "product_option_values_label_check" CHECK (length(btrim("label")) > 0),
  ADD CONSTRAINT "product_option_values_color_hex_check" CHECK ("color_hex" IS NULL OR "color_hex" ~ '^#[0-9a-f]{6}$'),
  ADD CONSTRAINT "product_option_values_sort_order_check" CHECK ("sort_order" >= 0);

ALTER TABLE "product_variants"
  ADD CONSTRAINT "product_variants_price_minor_check" CHECK ("price_minor" >= 0),
  ADD CONSTRAINT "product_variants_compare_at_price_minor_check"
    CHECK ("compare_at_price_minor" IS NULL OR "compare_at_price_minor" > "price_minor"),
  ADD CONSTRAINT "product_variants_stock_on_hand_check" CHECK ("stock_on_hand" >= 0),
  ADD CONSTRAINT "product_variants_sku_normalized_check" CHECK ("sku" IS NULL OR "sku" = upper(btrim("sku"))),
  ADD CONSTRAINT "product_variants_archived_check"
    CHECK ("archived_at" IS NULL OR ("is_active" = false AND "stock_on_hand" = 0));

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_options_snapshot_check"
    CHECK ("options_snapshot" IS NULL OR jsonb_typeof("options_snapshot") = 'array');

ALTER TABLE "store_settings"
  ADD CONSTRAINT "store_settings_announcement_check"
    CHECK (NOT "announcement_enabled" OR length(btrim(coalesce("announcement_text", ''))) > 0);

ALTER TABLE "size_guide_settings"
  ADD CONSTRAINT "size_guide_settings_singleton_check" CHECK ("id" = 1),
  ADD CONSTRAINT "size_guide_settings_published_check"
    CHECK (NOT "is_published" OR length(btrim(coalesce("system_name", ''))) > 0);

-- La circunferencia debe corresponder al diámetro (π·d) con 0,6 mm de tolerancia por redondeo.
ALTER TABLE "ring_size_equivalences"
  ADD CONSTRAINT "ring_size_equivalences_measure_check"
    CHECK (
      "diameter_hundredths" BETWEEN 1000 AND 3000
      AND abs("circumference_hundredths" - "diameter_hundredths" * 3.14159265) <= 60
    );
