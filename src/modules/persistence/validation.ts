import { z } from "zod";

import { combinationKey } from "@/modules/catalog/variants";

const MAX_PRODUCT_IMAGE_BYTES = 6 * 1024 * 1024;
const allowedProductImageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

const slugSchema = z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const minorUnitsSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "Debe expresarse como entero en unidades monetarias menores")
  .transform((value) => BigInt(value))
  .refine((value) => value <= 9_000_000_000_000_000n, "Importe fuera de rango");

const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema.pipe(z.string().max(120)),
  description: z.string().trim().max(2000).optional().nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0),
});

const collectionInputSchema = categoryInputSchema;

const optionalMinorUnitsSchema = z.preprocess((value) => (value === "" || value === undefined ? null : value), minorUnitsSchema.nullable());

const productFieldsSchema = z.object({
  categoryId: z.string().uuid(),
  collectionId: z.preprocess((value) => value || null, z.string().uuid().nullable()),
  name: z.string().trim().min(1).max(160),
  slug: slugSchema,
  description: z.string().trim().min(1).max(5000),
  material: z.enum(["SILVER_925", "SILVER_950", "GOLD", "SILVER_GOLD", "STONES"]),
  priceMinor: minorUnitsSchema,
  compareAtPriceMinor: optionalMinorUnitsSchema,
  inquiryEnabled: z.boolean().default(true),
  inquiryMessage: z.preprocess((value) => (typeof value === "string" && value.trim() ? value : null), z.string().trim().max(300).nullable()),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
});

function requireHigherCompareAt(value: { priceMinor: bigint; compareAtPriceMinor: bigint | null }, context: z.RefinementCtx) {
  if (value.compareAtPriceMinor !== null && value.compareAtPriceMinor <= value.priceMinor) {
    context.addIssue({ code: "custom", path: ["compareAtPriceMinor"], message: "El precio anterior debe ser mayor al precio actual" });
  }
}

const productInputSchema = productFieldsSchema.superRefine(requireHigherCompareAt);

// Sólo en el alta: el saldo inicial se registra como movimiento OPENING_BALANCE.
// Después, el stock cambia únicamente desde Inventario.
const MAX_INITIAL_STOCK = 100_000;
const productCreateInputSchema = productFieldsSchema.extend({
  creationKey: z.string().uuid(),
  initialStock: z.number().int().min(0).max(MAX_INITIAL_STOCK),
}).superRefine(requireHigherCompareAt);

function slugFromName(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180)
    .replace(/-+$/g, "");
}

const productImageInputSchema = z.object({
  productId: z.string().uuid(),
  cloudinaryPublicId: z.string().trim().min(1).max(255),
  secureUrl: z.string().url().startsWith("https://").refine((value) => new URL(value).hostname === "res.cloudinary.com", "La URL no pertenece a Cloudinary"),
  altText: z.string().trim().min(1).max(240),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  format: z.enum(["jpg", "jpeg", "png", "webp", "avif"]),
  sortOrder: z.number().int().min(0),
});

const productImageFileSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, "El archivo está vacío")
  .refine((file) => file.size <= MAX_PRODUCT_IMAGE_BYTES, "La imagen supera el máximo de 6 MB")
  .refine(
    (file) => allowedProductImageTypes.includes(file.type as (typeof allowedProductImageTypes)[number]),
    "Formato no permitido",
  );

const inventoryAdjustmentSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.preprocess((value) => value || null, z.string().uuid().nullable()),
  quantityDelta: z.number().int().refine((value) => value !== 0, "El ajuste no puede ser cero"),
  reason: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().uuid(),
});

const orderIdSchema = z.string().uuid();
const orderReasonSchema = z.string().trim().min(3).max(500);

const orderRequestItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullish().transform((value) => value ?? undefined),
  quantity: z.number().int().min(1).max(99),
});

const orderRequestInputSchema = z
  .object({
    customerName: z.string().trim().min(2).max(100).transform((value) => value.replace(/\s+/g, " ")),
    customerPhone: z
      .string()
      .trim()
      .transform((value) => value.replace(/\D/g, ""))
      .pipe(z.string().regex(/^\d{8,15}$/, "Ingresá un teléfono con código de país")),
    customerAddress: z
      .string()
      .trim()
      .min(5, "Ingresá una dirección completa")
      .max(240)
      .transform((value) => value.replace(/\s+/g, " ")),
    idempotencyKey: z.string().uuid(),
    items: z.array(orderRequestItemSchema).min(1).max(20),
  })
  .superRefine((value, context) => {
    const uniqueIds = new Set(value.items.map((item) => `${item.productId}:${item.variantId ?? ""}`));
    if (uniqueIds.size !== value.items.length) {
      context.addIssue({ code: "custom", path: ["items"], message: "El carrito contiene productos duplicados" });
    }
  });

const storeSettingsSchema = z.object({
  whatsappPhone: z.string().trim().regex(/^\d{8,15}$/),
  whatsappIntro: z.string().trim().min(1).max(500),
  announcementEnabled: z.boolean().default(false),
  announcementText: z.preprocess((value) => (typeof value === "string" && value.trim() ? value : null), z.string().trim().max(160).nullable()),
  // Sólo rutas internas o https: evita esquemas ejecutables en un enlace público.
  announcementHref: z.preprocess(
    (value) => (typeof value === "string" && value.trim() ? value.trim() : null),
    z.string().max(300).regex(/^(?:\/(?!\/)|https:\/\/)\S*$/, "Usá una ruta interna (/catalogo) o un enlace https").nullable(),
  ),
}).refine((value) => !value.announcementEnabled || value.announcementText, {
  path: ["announcementText"],
  message: "Escribí el texto del anuncio",
});

const MAX_OPTIONS = 5;
const MAX_VARIANTS = 300;

const variantConfigurationSchema = z
  .object({
    enabled: z.boolean(),
    saveKey: z.string().uuid(),
    stockReason: z.string().trim().max(500).default(""),
    options: z.array(z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1, "Escribí el nombre de la característica").max(60),
      kind: z.enum(["RING_SIZE", "LENGTH", "COLOR", "CUSTOM"]),
      values: z.array(z.object({
        id: z.string().uuid(),
        label: z.string().trim().min(1, "Escribí el nombre de cada valor").max(60),
        colorHex: z.string().toLowerCase().regex(/^#[0-9a-f]{6}$/, "Color inválido").nullable(),
        swatchImageId: z.string().uuid().nullable(),
      })).max(60),
    })).max(MAX_OPTIONS),
    variants: z.array(z.object({
      id: z.string().uuid(),
      valueIds: z.array(z.string().uuid()).max(MAX_OPTIONS),
      sku: z.preprocess((value) => (typeof value === "string" && value.trim() ? value : null), z.string().trim().toUpperCase().max(64).nullable()),
      priceMinor: minorUnitsSchema,
      compareAtPriceMinor: optionalMinorUnitsSchema,
      availability: z.enum(["STOCK", "ON_REQUEST"]),
      isActive: z.boolean(),
      imageIds: z.array(z.string().uuid()).max(40),
      expectedStock: z.number().int().min(0),
      stock: z.number().int().min(0, "El stock no puede ser negativo").max(MAX_INITIAL_STOCK),
    })).max(MAX_VARIANTS),
  })
  .superRefine((value, context) => {
    if (!value.enabled) return;
    const fail = (message: string) => context.addIssue({ code: "custom", path: ["variants"], message });
    if (!value.options.length) fail("Agregá al menos una característica o desactivá las variantes.");
    if (value.options.some((option) => !option.values.length)) fail("Cada característica necesita al menos un valor.");
    if (!value.variants.length) fail("Generá al menos una combinación.");
    const normalized = (text: string) => text.toLocaleLowerCase("es");
    if (new Set(value.options.map((option) => normalized(option.name))).size !== value.options.length) {
      fail("Hay características con el mismo nombre.");
    }
    for (const option of value.options) {
      if (new Set(option.values.map((item) => normalized(item.label))).size !== option.values.length) {
        fail(`Hay valores repetidos en ${option.name}.`);
      }
    }
    const allIds = [...value.options.map((option) => option.id), ...value.options.flatMap((option) => option.values.map((item) => item.id))];
    if (new Set(allIds).size !== allIds.length || new Set(value.variants.map((variant) => variant.id)).size !== value.variants.length) {
      fail("Hay identificadores repetidos.");
    }
    const complete = value.variants.every(
      (variant) =>
        variant.valueIds.length === value.options.length &&
        value.options.every((option, index) => option.values.some((item) => item.id === variant.valueIds[index])),
    );
    if (!complete) fail("Hay combinaciones incompletas.");
    if (new Set(value.variants.map((variant) => combinationKey(variant.valueIds))).size !== value.variants.length) {
      fail("Hay combinaciones repetidas.");
    }
    const skus = value.variants.flatMap((variant) => variant.sku ?? []);
    if (new Set(skus).size !== skus.length) fail("Hay SKU repetidos.");
    if (value.variants.some((variant) => variant.compareAtPriceMinor !== null && variant.compareAtPriceMinor <= variant.priceMinor)) {
      fail("El precio anterior debe ser mayor al precio actual.");
    }
  });

const sizeGuideSchema = z
  .object({
    systemName: z.preprocess((value) => (typeof value === "string" && value.trim() ? value : null), z.string().trim().max(120).nullable()),
    notes: z.preprocess((value) => (typeof value === "string" && value.trim() ? value : null), z.string().trim().max(500).nullable()),
    isPublished: z.boolean(),
    rows: z.array(z.object({
      sizeLabel: z.string().trim().min(1, "Completá el talle de cada fila").max(20),
      diameterHundredths: z.number().int().min(1000, "El diámetro debe estar entre 10 y 30 mm").max(3000, "El diámetro debe estar entre 10 y 30 mm"),
      circumferenceHundredths: z.number().int().positive(),
    })).max(80),
  })
  .superRefine((value, context) => {
    const fail = (message: string) => context.addIssue({ code: "custom", path: ["rows"], message });
    for (const row of value.rows) {
      if (Math.abs(row.circumferenceHundredths - row.diameterHundredths * 3.14159265) > 60) {
        fail(`El talle ${row.sizeLabel} no es consistente: la circunferencia debe ser aproximadamente el diámetro × 3,1416.`);
      }
    }
    if (new Set(value.rows.map((row) => row.sizeLabel.toLocaleLowerCase("es"))).size !== value.rows.length) fail("Hay talles repetidos.");
    if (new Set(value.rows.map((row) => row.circumferenceHundredths)).size !== value.rows.length) fail("Hay circunferencias repetidas.");
    if (value.isPublished && !value.systemName) fail("Indicá qué sistema de talles usa la joyería antes de publicar.");
    if (value.isPublished && value.rows.length < 2) fail("Cargá al menos dos talles verificados antes de publicar.");
  });

export {
  categoryInputSchema,
  collectionInputSchema,
  inventoryAdjustmentSchema,
  minorUnitsSchema,
  orderIdSchema,
  orderReasonSchema,
  orderRequestInputSchema,
  orderRequestItemSchema,
  productImageInputSchema,
  productCreateInputSchema,
  productImageFileSchema,
  productInputSchema,
  slugFromName,
  sizeGuideSchema,
  storeSettingsSchema,
  variantConfigurationSchema,
  allowedProductImageTypes,
  MAX_INITIAL_STOCK,
  MAX_PRODUCT_IMAGE_BYTES,
};
