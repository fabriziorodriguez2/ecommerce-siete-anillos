"use client";

import { usePathname } from "next/navigation";

import { DemoNotice } from "@/components/store/demo-notice";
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
      <DemoNotice />
      <StoreHeader />
      {children}
      <StoreFooter />
    </CartProvider>
  );
}

export { AppChrome };
