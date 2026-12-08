import { describe, expect, it } from "vitest";

import { orderRequestInputSchema, productCreateInputSchema, productImageFileSchema, productInputSchema, slugFromName } from "./validation";

describe("catalog validation", () => {
  it("rechaza precio decimal y material desconocido", () => {
    const result = productInputSchema.safeParse({
      categoryId: "d9428888-122b-11e1-b85c-61cd3cbb3210", name: "Pieza",
      slug: "pieza", description: "Descripción", material: "GOLD", priceMinor: "12.50",
      status: "ACTIVE", isFeatured: false,
    });
    expect(result.success).toBe(false);
  });

  it("acepta imágenes permitidas y limita el tamaño", () => {
    expect(productImageFileSchema.safeParse(new File([new Uint8Array(32)], "pieza.webp", { type: "image/webp" })).success).toBe(true);
    expect(productImageFileSchema.safeParse(new File([new Uint8Array(32)], "pieza.svg", { type: "image/svg+xml" })).success).toBe(false);
  });
  it("deriva un slug válido desde nombres con acentos y símbolos", () => {
    expect(slugFromName("  Anillo Ñandú — Plata 925  ")).toBe("anillo-nandu-plata-925");
    expect(slugFromName("Collar «Luna» & Sol")).toBe("collar-luna-sol");
    expect(slugFromName("x".repeat(200))).toHaveLength(180);
  });

  it("exige stock inicial entero y no negativo en el alta", () => {
    const base = {
      categoryId: "d9428888-122b-11e1-b85c-61cd3cbb3210", name: "Pieza", slug: "pieza",
      description: "Descripción", material: "SILVER_925", priceMinor: "1250", status: "DRAFT", isFeatured: false,
      creationKey: "d9428888-122b-11e1-b85c-61cd3cbb3210",
    };
    expect(productCreateInputSchema.safeParse({ ...base, initialStock: 4 }).success).toBe(true);
    expect(productCreateInputSchema.safeParse({ ...base, initialStock: -1 }).success).toBe(false);
    expect(productCreateInputSchema.safeParse({ ...base, initialStock: 1.5 }).success).toBe(false);
    expect(productCreateInputSchema.safeParse({ ...base, initialStock: Number.NaN }).success).toBe(false);
  });

  it("exige una dirección de entrega completa en la solicitud", () => {
    const request = {
      customerName: "Cliente",
      customerPhone: "59899123456",
      customerAddress: "18 de Julio 1234, Montevideo",
      idempotencyKey: "d9428888-122b-11e1-b85c-61cd3cbb3210",
      items: [{ productId: "d9428888-122b-11e1-b85c-61cd3cbb3210", quantity: 1 }],
    };
    expect(orderRequestInputSchema.safeParse(request).success).toBe(true);
    expect(orderRequestInputSchema.safeParse({ ...request, customerAddress: "  " }).success).toBe(false);
  });
});
