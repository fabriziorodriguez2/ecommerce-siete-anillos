import { describe, expect, it } from "vitest";

import { buildInquiryMessage, buildWhatsAppMessage, buildWhatsAppUrl } from "./message";

describe("mensajes de WhatsApp", () => {
  it("detalla cada pieza con sus características, cantidades y total exacto", () => {
    const message = buildWhatsAppMessage({
      publicNumber: "SA-ABCDEF123456",
      customerName: "María",
      customerPhone: "59899123456",
      customerAddress: "18 de Julio 1234, Montevideo",
      intro: "Hola, ¿cómo están? Quisiera realizar el siguiente pedido:",
      subtotalMinor: "450000",
      items: [
        { name: "Anillo Aurora", options: [{ name: "Talle", value: "16" }, { name: "Piedra", value: "Verde esmeralda" }], quantity: 1, unitPriceMinor: "170000" },
        { name: "Cadena Clásica", options: [{ name: "Largo", value: "50 cm" }], quantity: 2, unitPriceMinor: "140000" },
      ],
    }).replace(/\u00a0/g, " ");
    expect(message).toContain("Quisiera realizar el siguiente pedido:\n\n• Anillo Aurora\n  Talle: 16\n  Piedra: Verde esmeralda\n  Cantidad: 1\n  Precio: $ 1.700\n");
    expect(message).toContain("• Cadena Clásica\n  Largo: 50 cm\n  Cantidad: 2\n  Precio unitario: $ 1.400\n  Subtotal: $ 2.800\n");
    expect(message).toContain("Total: $ 4.500");
    expect(message).toContain("Solicitud: SA-ABCDEF123456");
    expect(message).toContain("Teléfono: 59899123456");
    expect(message).toContain("Dirección: 18 de Julio 1234, Montevideo");
    expect(message).toContain("no confirma la compra");
    expect(buildWhatsAppUrl("59899111222", message)).toMatch(/^https:\/\/wa\.me\/59899111222\?text=/);
  });

  it("arma consultas contextuales y no deja que un nombre agregue líneas al mensaje", () => {
    const url = "https://www.sieteanillos.com/productos/aurora";
    expect(buildInquiryMessage({ reason: "size", productName: "Anillo Aurora", url })).toBe(
      `Hola, ¿cómo están? Me interesa el anillo Aurora y quería consultar si lo tienen disponible en otra medida.\n\n${url}`,
    );
    expect(buildInquiryMessage({ reason: "length", productName: "Cadena\nClásica", options: [{ name: "Baño", value: "Oro" }], url })).toBe(
      `Hola, ¿cómo están? Me interesa “Cadena Clásica” y quería consultar si lo tienen disponible en otro largo.\n\nBaño: Oro\n\n${url}`,
    );
    expect(buildInquiryMessage({ reason: "general" })).toBe("Hola, ¿cómo están? Quería hacerles una consulta.");
  });
});
