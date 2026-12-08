import type { MetadataRoute } from "next";

import { getServerEnv } from "@/lib/env/server";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getServerEnv().SITE_URL;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/carrito"] },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
