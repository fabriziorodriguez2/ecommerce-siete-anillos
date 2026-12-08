"use client";

import { usePathname } from "next/navigation";

import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { CartProvider } from "@/modules/cart";

function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return children;
  }

  return (
    <CartProvider>
      <StoreHeader />
      {children}
      <StoreFooter />
    </CartProvider>
  );
}

export { AppChrome };
