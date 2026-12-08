-- Material is required by the public catalog filters. The default keeps this
-- migration compatible with existing rows; administrators can correct legacy
-- products from the regular edit screen after deployment.
CREATE TYPE "product_material" AS ENUM ('SILVER_925', 'SILVER_950', 'SILVER_GOLD', 'STONES');

ALTER TABLE "products"
  ADD COLUMN "material" "product_material" NOT NULL DEFAULT 'SILVER_925';

CREATE INDEX "products_material_status_idx" ON "products"("material", "status");
