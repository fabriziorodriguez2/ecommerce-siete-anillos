import { describe, expect, it } from "vitest";

import { buildWhatsAppMessage, buildWhatsAppUrl } from "./message";

describe("WhatsApp order message", () => {
  it("incluye referencia, snapshots, cantidades y total exacto", () => {
    const message = buildWhatsAppMessage({
      publicNumber: "SA-ABCDEF123456",
      customerName: "María",
      customerPhone: "59899123456",
      customerAddress: "18 de Julio 1234, Montevideo",
      intro: "Hola, quiero consultar:",
      subtotalMinor: "246800",
      items: [{ sku: "ANI-1", name: "Anillo", quantity: 2, unitPriceMinor: "123400" }],
    });
    expect(message).toContain("SA-ABCDEF123456");
    expect(message).toContain("2 × Anillo (ANI-1)");
    expect(message).toContain("Teléfono: 59899123456");
    expect(message).toContain("Dirección: 18 de Julio 1234, Montevideo");
    expect(message).toContain("$ 2.468");
    expect(message).toContain("no confirma la compra");
    expect(buildWhatsAppUrl("59899111222", message)).toMatch(/^https:\/\/wa\.me\/59899111222\?text=/);
  });
});
