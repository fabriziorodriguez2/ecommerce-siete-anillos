import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";

import { AppChrome } from "@/components/layout/app-chrome";
import { getServerEnv } from "@/lib/env/server";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getServerEnv().SITE_URL),
  title: {
    default: "Siete Anillos — Joyería en Uruguay",
    template: "%s · Siete Anillos",
  },
  description: "Catálogo de joyería de Siete Anillos en Montevideo, con envíos a Uruguay y consultas por WhatsApp.",
  openGraph: {
    type: "website",
    locale: "es_UY",
    title: "Siete Anillos — Joyería en Uruguay",
    description: "Catálogo de joyería de Siete Anillos en Montevideo.",
    url: "/",
    images: [{ url: "/images/brand/siete-anillos-og.jpg", width: 1006, height: 1006, alt: "Logo de Siete Anillos, en cada detalle" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${manrope.variable} ${cormorant.variable}`}>
      <body>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
