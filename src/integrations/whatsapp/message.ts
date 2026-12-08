import { formatUyu } from "@/modules/catalog";

type WhatsAppOrderLine = {
  sku: string;
  name: string;
  quantity: number;
  unitPriceMinor: string;
};

type WhatsAppOrder = {
  publicNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  intro: string;
  subtotalMinor: string;
  items: WhatsAppOrderLine[];
};

function singleLine(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function buildWhatsAppMessage(order: WhatsAppOrder) {
  return [
    order.intro.trim(),
    "",
    `Solicitud: ${order.publicNumber}`,
    `Nombre: ${singleLine(order.customerName)}`,
    `Teléfono: ${singleLine(order.customerPhone)}`,
    `Dirección: ${singleLine(order.customerAddress)}`,
    "",
    ...order.items.map(
      (item) => `• ${item.quantity} × ${singleLine(item.name)} (${item.sku}) — ${formatUyu((BigInt(item.unitPriceMinor) * BigInt(item.quantity)).toString())}`,
    ),
    "",
    `Total estimado: ${formatUyu(order.subtotalMinor)}`,
    "",
    "Esta solicitud no confirma la compra ni reserva las piezas hasta la confirmación de Siete Anillos.",
  ].join("\n");
}

function buildWhatsAppUrl(phone: string, message: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function buildAdminContactUrl(phone: string, customerName: string, publicNumber: string) {
  const message = `Hola ${customerName}, te contactamos de Siete Anillos por tu solicitud ${publicNumber}.`;
  return buildWhatsAppUrl(phone, message);
}

export { buildAdminContactUrl, buildWhatsAppMessage, buildWhatsAppUrl, type WhatsAppOrder };
