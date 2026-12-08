export type OrderContinuation = {
  publicNumber: string;
  subtotalMinor: string;
  message: string;
  whatsappUrl: string;
};

export type OrderRequestActionState = {
  error?: string;
  fieldErrors?: { customerName?: string[]; customerPhone?: string[]; customerAddress?: string[]; items?: string[] };
  result?: OrderContinuation;
};
