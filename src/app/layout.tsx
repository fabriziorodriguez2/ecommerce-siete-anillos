import type { Metadata } from "next";
import { Manrope, Newsreader } from "next/font/google";

import { JsonLd } from "@/components/seo/json-ld";
import { getServerEnv } from "@/lib/env/server";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

const siteUrl = getServerEnv().SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Siete Anillos — Joyería en Uruguay",
    template: "%s · Siete Anillos",
  },
  description: "Catálogo de joyería de Siete Anillos en Montevideo, con envíos a Uruguay y consultas por WhatsApp.",
  applicationName: "Siete Anillos",
  creator: "Siete Anillos",
  publisher: "Siete Anillos",
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: "website",
    locale: "es_UY",
    title: "Siete Anillos — Joyería en Uruguay",
    description: "Catálogo de joyería de Siete Anillos en Montevideo.",
    url: "/",
    siteName: "Siete Anillos",
    images: [{ url: "/images/brand/siete-anillos-og.jpg", width: 1006, height: 1006, alt: "Siete Anillos, joyería en Montevideo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Siete Anillos — Joyería en Uruguay",
    description: "Joyas disponibles en Montevideo, con envíos a todo Uruguay y consultas por WhatsApp.",
    images: ["/images/brand/siete-anillos-og.jpg"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${manrope.variable} ${newsreader.variable}`}>
      <body>
        <JsonLd data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": `${siteUrl}/#organization`,
            name: "Siete Anillos",
            url: siteUrl,
            logo: `${siteUrl}/images/brand/siete-anillos-emblem-round.png`,
            sameAs: ["https://www.instagram.com/siete.anillos/"],
            contactPoint: {
              "@type": "ContactPoint",
              telephone: "+59897774665",
              contactType: "customer service",
              availableLanguage: "Spanish",
            },
            areaServed: { "@type": "Country", name: "Uruguay" },
            location: { "@type": "Place", name: "Montevideo, Uruguay" },
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            name: "Siete Anillos",
            url: siteUrl,
            inLanguage: "es-UY",
            publisher: { "@id": `${siteUrl}/#organization` },
          },
        ]} />
        {children}
      </body>
    </html>
  );
}
