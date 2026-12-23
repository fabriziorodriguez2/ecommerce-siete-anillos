import { formatUyu, type SelectedOption } from "@/modules/catalog";

type WhatsAppOrderLine = {
  name: string;
  options?: SelectedOption[];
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

function orderLine(item: WhatsAppOrderLine) {
  const total = formatUyu((BigInt(item.unitPriceMinor) * BigInt(item.quantity)).toString());
  return [
    `• ${singleLine(item.name)}`,
    ...(item.options ?? []).map((option) => `  ${singleLine(option.name)}: ${singleLine(option.value)}`),
    `  Cantidad: ${item.quantity}`,
    ...(item.quantity > 1
      ? [`  Precio unitario: ${formatUyu(item.unitPriceMinor)}`, `  Subtotal: ${total}`]
      : [`  Precio: ${total}`]),
    "",
  ];
}

function buildWhatsAppMessage(order: WhatsAppOrder) {
  return [
    order.intro.trim(),
    "",
    ...order.items.flatMap(orderLine),
    `Total: ${formatUyu(order.subtotalMinor)}`,
    "",
    `Solicitud: ${order.publicNumber}`,
    `Nombre: ${singleLine(order.customerName)}`,
    `Teléfono: ${singleLine(order.customerPhone)}`,
    `Dirección: ${singleLine(order.customerAddress)}`,
    "",
    "Esta solicitud no confirma la compra ni reserva las piezas hasta la confirmación de Siete Anillos.",
  ].join("\n");
}

type InquiryReason = "size" | "length" | "on-request" | "out-of-stock" | "size-help" | "general";

type WhatsAppInquiry = {
  reason: InquiryReason;
  productName?: string;
  /** Texto propio del producto, configurado en el panel. */
  customMessage?: string;
  options?: SelectedOption[];
  url?: string;
};

const inquiryRequests: Record<InquiryReason, string> = {
  size: "quería consultar si lo tienen disponible en otra medida",
  length: "quería consultar si lo tienen disponible en otro largo",
  "on-request": "quería consultar por esta opción",
  "out-of-stock": "quería consultar si va a volver a estar disponible",
  "size-help": "quería ayuda para elegir mi talle",
  general: "quería hacerles una consulta",
};

/** "Me interesa el anillo Aurora" sin repetir la palabra cuando el nombre ya la incluye. */
function interestIn(name: string, isRing: boolean) {
  if (!isRing || /^(alianzas?|cintillos?|solitarios?)\b/i.test(name)) return `Me interesa “${name}”`;
  return `Me interesa el anillo ${name.replace(/^anillos?\s+/i, "")}`;
}

function buildInquiryMessage(inquiry: WhatsAppInquiry) {
  const greeting = "Hola, ¿cómo están?";
  const request = inquiryRequests[inquiry.reason];
  const name = inquiry.productName ? singleLine(inquiry.productName) : "";
  const opening = !name
    ? `${greeting} ${request.charAt(0).toUpperCase()}${request.slice(1)}.`
    : inquiry.customMessage && inquiry.reason === "general"
      ? `${greeting} ${singleLine(inquiry.customMessage)}\n\n${name}`
      : `${greeting} ${interestIn(name, inquiry.reason === "size" || inquiry.reason === "size-help")} y ${request}.`;
  return [
    opening,
    ...(inquiry.options?.length
      ? ["", ...inquiry.options.map((option) => `${singleLine(option.name)}: ${singleLine(option.value)}`)]
      : []),
    ...(inquiry.url ? ["", inquiry.url] : []),
  ].join("\n");
}

function buildWhatsAppUrl(phone: string, message: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function buildAdminContactUrl(phone: string, customerName: string, publicNumber: string) {
  const message = `Hola ${customerName}, te contactamos de Siete Anillos por tu solicitud ${publicNumber}.`;
  return buildWhatsAppUrl(phone, message);
}

export {
  buildAdminContactUrl,
  buildInquiryMessage,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  type InquiryReason,
  type WhatsAppInquiry,
  type WhatsAppOrder,
};
