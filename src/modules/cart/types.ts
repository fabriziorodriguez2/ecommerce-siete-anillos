export type CartItem = {
  productId: string;
  /** Ausente en productos simples y en carritos guardados antes de que existieran variantes. */
  variantId?: string;
  quantity: number;
};

export type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  addItem: (productId: string, quantity?: number, variantId?: string) => void;
  updateQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => void;
  clearCart: () => void;
};
