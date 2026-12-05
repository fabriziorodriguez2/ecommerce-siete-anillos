import type { CartItem } from "./types";

const STORAGE_KEY = "siete-anillos-cart-v2";
const EMPTY_CART: CartItem[] = [];

let items: CartItem[] = EMPTY_CART;
let loaded = false;
const listeners = new Set<() => void>();

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.productId === "string" &&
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

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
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
  add(productId: string, quantity = 1) {
    const existing = items.find((item) => item.productId === productId);
    const nextQuantity = Math.min(99, (existing?.quantity ?? 0) + quantity);
    const nextItems = existing
      ? items.map((item) => (item.productId === productId ? { ...item, quantity: nextQuantity } : item))
      : [...items, { productId, quantity: Math.max(1, Math.min(99, quantity)) }];
    emit(nextItems);
  },
  update(productId: string, quantity: number) {
    if (quantity <= 0) {
      emit(items.filter((item) => item.productId !== productId));
      return;
    }

    emit(
      items.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.min(99, quantity) } : item,
      ),
    );
  },
  remove(productId: string) {
    emit(items.filter((item) => item.productId !== productId));
  },
  clear() {
    emit(EMPTY_CART);
  },
  resetForTests() {
    loaded = false;
    items = EMPTY_CART;
  },
};
