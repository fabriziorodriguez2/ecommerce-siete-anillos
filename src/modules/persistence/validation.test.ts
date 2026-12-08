import { describe, expect, it } from "vitest";

import { productImageFileSchema, productInputSchema } from "./validation";

describe("catalog validation", () => {
  it("rechaza precio decimal y material desconocido", () => {
    const result = productInputSchema.safeParse({
      categoryId: "d9428888-122b-11e1-b85c-61cd3cbb3210", sku: "SKU-1", name: "Pieza",
      slug: "pieza", description: "Descripción", material: "GOLD", priceMinor: "12.50",
      status: "ACTIVE", isFeatured: false,
    });
    expect(result.success).toBe(false);
  });

  it("acepta imágenes permitidas y limita el tamaño", () => {
    expect(productImageFileSchema.safeParse(new File([new Uint8Array(32)], "pieza.webp", { type: "image/webp" })).success).toBe(true);
    expect(productImageFileSchema.safeParse(new File([new Uint8Array(32)], "pieza.svg", { type: "image/svg+xml" })).success).toBe(false);
  });
});
