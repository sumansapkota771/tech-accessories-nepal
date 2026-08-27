const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

export function getCanonicalUrl(pathname: string, baseUrl?: string): string {
  const base = baseUrl || SITE_URL
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`
  return `${base}${cleanPath}`
}
