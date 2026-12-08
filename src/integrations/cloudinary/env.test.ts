import { describe, expect, it } from "vitest";

import { cloudinaryEnvSchema } from "./env";

describe("cloudinaryEnvSchema", () => {
  it("acepta credenciales reales y recorta espacios accidentales", () => {
    const parsed = cloudinaryEnvSchema.parse({
      CLOUDINARY_CLOUD_NAME: " tienda ",
      CLOUDINARY_API_KEY: "123456789012345",
      CLOUDINARY_API_SECRET: "abcDEF_123-xyz",
    });
    expect(parsed.CLOUDINARY_CLOUD_NAME).toBe("tienda");
  });

  it("rechaza variables faltantes, vacías o con valores de .env.example", () => {
    expect(cloudinaryEnvSchema.safeParse({}).success).toBe(false);
    expect(cloudinaryEnvSchema.safeParse({
      CLOUDINARY_CLOUD_NAME: "tienda", CLOUDINARY_API_KEY: "  ", CLOUDINARY_API_SECRET: "x",
    }).success).toBe(false);
    expect(cloudinaryEnvSchema.safeParse({
      CLOUDINARY_CLOUD_NAME: "replace-with-cloud-name",
      CLOUDINARY_API_KEY: "replace-with-api-key",
      CLOUDINARY_API_SECRET: "replace-with-api-secret",
    }).success).toBe(false);
  });
});
