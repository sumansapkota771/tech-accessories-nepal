import { SITE_URL } from "@/lib/site-config"

export function getCanonicalUrl(pathname: string, baseUrl?: string): string {
  const base = baseUrl || SITE_URL
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`
  return `${base}${cleanPath}`
}
