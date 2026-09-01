import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site-config"

export default function robots(): MetadataRoute.Robots {
  const siteUrl = SITE_URL

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/vendor", "/api", "/auth", "/checkout", "/cart"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
