import type { OrderContinuation } from "@/modules/orders/types";

const STORAGE_KEY = "siete-anillos-last-request-v1";
const listeners = new Set<() => void>();
let current: OrderContinuation | null = null;
let loaded = false;

function isOrderContinuation(value: unknown): value is OrderContinuation {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.publicNumber === "string" && /^SA-[A-F0-9]{12}$/.test(item.publicNumber)
    && typeof item.subtotalMinor === "string" && /^\d+$/.test(item.subtotalMinor)
    && typeof item.message === "string" && item.message.length <= 3500
    && typeof item.whatsappUrl === "string" && item.whatsappUrl.startsWith("https://wa.me/");
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : null;
    current = isOrderContinuation(parsed) ? parsed : null;
  } catch {
    current = null;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

const continuationStore = {
  subscribe(listener: () => void) {
    load();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    load();
    return current;
  },
  getServerSnapshot() {
    return null;
  },
  save(value: OrderContinuation) {
    current = value;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    emit();
  },
  clear() {
    current = null;
    sessionStorage.removeItem(STORAGE_KEY);
    emit();
  },
};

export { continuationStore };
