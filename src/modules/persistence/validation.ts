import { z } from "zod";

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

const productInputSchema = z.object({
  categoryId: z.string().uuid(),
  sku: z.string().trim().toUpperCase().min(1).max(64).regex(/^[A-Z0-9][A-Z0-9._-]*$/),
  name: z.string().trim().min(1).max(160),
  slug: slugSchema,
  description: z.string().trim().min(1).max(5000),
  material: z.enum(["SILVER_925", "SILVER_950", "GOLD", "SILVER_GOLD", "STONES"]),
  priceMinor: minorUnitsSchema,
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
});

// Sólo en el alta: el saldo inicial se registra como movimiento OPENING_BALANCE.
// Después, el stock cambia únicamente desde Inventario.
const MAX_INITIAL_STOCK = 100_000;
const productCreateInputSchema = productInputSchema.extend({
  initialStock: z.number().int().min(0).max(MAX_INITIAL_STOCK),
});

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
  quantityDelta: z.number().int().refine((value) => value !== 0, "El ajuste no puede ser cero"),
  reason: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().uuid(),
});

const orderIdSchema = z.string().uuid();
const orderReasonSchema = z.string().trim().min(3).max(500);

const orderRequestItemSchema = z.object({
  productId: z.string().uuid(),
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
    const uniqueIds = new Set(value.items.map((item) => item.productId));
    if (uniqueIds.size !== value.items.length) {
      context.addIssue({ code: "custom", path: ["items"], message: "El carrito contiene productos duplicados" });
    }
  });

const storeSettingsSchema = z.object({
  whatsappPhone: z.string().trim().regex(/^\d{8,15}$/),
  whatsappIntro: z.string().trim().min(1).max(500),
});

export {
  categoryInputSchema,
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
  storeSettingsSchema,
  allowedProductImageTypes,
  MAX_INITIAL_STOCK,
  MAX_PRODUCT_IMAGE_BYTES,
};
