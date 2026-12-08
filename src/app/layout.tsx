import type { Metadata } from "next";
import { Manrope } from "next/font/google";

import { AppChrome } from "@/components/layout/app-chrome";
import { getServerEnv } from "@/lib/env/server";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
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
    images: [{ url: "/images/editorial/anillos-borde-dorado.webp", width: 222, height: 292, alt: "Dos anillos de Siete Anillos" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={manrope.variable}>
      <body>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
