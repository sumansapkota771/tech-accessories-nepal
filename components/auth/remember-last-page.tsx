"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { rememberPage } from "@/lib/auth-redirect"

/** Records each page visited so login can return the visitor to it. Renders nothing. */
export function RememberLastPage() {
  const pathname = usePathname()
  const query = useSearchParams().toString()

  useEffect(() => {
    rememberPage(query ? `${pathname}?${query}` : pathname)
  }, [pathname, query])

  return null
}
