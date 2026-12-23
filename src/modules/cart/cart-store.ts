import type { CartItem } from "./types";

const STORAGE_KEY = "siete-anillos-cart-v2";
const EMPTY_CART: CartItem[] = [];

/** Dos variantes del mismo producto son líneas distintas. */
export function cartLineKey(item: Pick<CartItem, "productId" | "variantId">) {
  return item.variantId ? `${item.productId}:${item.variantId}` : item.productId;
}

let items: CartItem[] = EMPTY_CART;
let loaded = false;
const listeners = new Set<() => void>();

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.productId === "string" &&
    (candidate.variantId === undefined || typeof candidate.variantId === "string") &&
    typeof candidate.quantity === "number" &&
    Number.isInteger(candidate.quantity) &&
    candidate.quantity > 0 &&
    candidate.quantity <= 99
  );
}

function readStorage() {
  if (typeof window === "undefined") return EMPTY_CART;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return EMPTY_CART;

    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

function emit(nextItems: CartItem[]) {
  items = nextItems;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Sin almacenamiento (navegación privada, cuota llena) el carrito sigue vivo en esta visita.
  }

  listeners.forEach((listener) => listener());
}

function load() {
  if (loaded) return;
  loaded = true;
  items = readStorage();
}

export const cartStore = {
  subscribe(listener: () => void) {
    load();
    listeners.add(listener);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      items = readStorage();
      listener();
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  },
  getSnapshot() {
    return items;
  },
  getServerSnapshot() {
    return EMPTY_CART;
  },
  add(productId: string, quantity = 1, variantId?: string) {
    const added: CartItem = { productId, quantity: Math.max(1, Math.min(99, quantity)), ...(variantId ? { variantId } : {}) };
    const key = cartLineKey(added);
    emit(
      items.some((item) => cartLineKey(item) === key)
        ? items.map((item) => (cartLineKey(item) === key ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item))
        : [...items, added],
    );
  },
  update(lineKey: string, quantity: number) {
    if (quantity <= 0) {
      cartStore.remove(lineKey);
      return;
    }
    emit(items.map((item) => (cartLineKey(item) === lineKey ? { ...item, quantity: Math.min(99, quantity) } : item)));
  },
  remove(lineKey: string) {
    emit(items.filter((item) => cartLineKey(item) !== lineKey));
  },
  clear() {
    emit(EMPTY_CART);
  },
  resetForTests() {
    loaded = false;
    items = EMPTY_CART;
  },
};
