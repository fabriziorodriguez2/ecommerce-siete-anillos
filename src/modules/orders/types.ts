export type OrderContinuation = {
  publicNumber: string;
  subtotalMinor: string;
  message: string;
  whatsappUrl: string;
};

export type OrderRequestActionState = {
  error?: string;
  fieldErrors?: { customerName?: string[]; customerPhone?: string[]; customerAddress?: string[]; items?: string[] };
  /** Lo que escribió la persona, para no perderlo cuando la solicitud vuelve con errores. */
  values?: { customerName: string; customerPhone: string; customerAddress: string };
  result?: OrderContinuation;
};
