"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Script from "next/script"
import { Button } from "@/components/ui/button"

const GA_ID = process.env.NEXT_PUBLIC_GA_ID
const KEY = "tan:consent"

/**
 * Google Analytics sets cookies, so it loads only after the visitor agrees.
 * Without a GA id there is nothing to ask about and nothing renders.
 */
export function AnalyticsConsent() {
  const [choice, setChoice] = useState<"accepted" | "declined" | "unset" | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem(KEY)
    setChoice(saved === "accepted" || saved === "declined" ? saved : "unset")
  }, [])

  if (!GA_ID || !/^G-[A-Z0-9]+$/.test(GA_ID) || choice === null || choice === "declined") return null

  const decide = (next: "accepted" | "declined") => {
    localStorage.setItem(KEY, next)
    setChoice(next)
  }

  if (choice === "accepted") {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config','${GA_ID}');`}
        </Script>
      </>
    )
  }

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-3 bottom-20 md:bottom-4 md:left-auto md:right-4 md:max-w-sm z-50 rounded-sm border border-[var(--rule)] bg-[var(--paper)] p-4 shadow-lg space-y-3"
    >
      <p className="text-sm text-[var(--ink-2)]">
        We'd like to use analytics cookies to see which pages help shoppers. Sign-in and cart work either way. See our{" "}
        <Link href="/privacy" className="underline">
          privacy policy
        </Link>
        .
      </p>
      <div className="flex gap-2">
        <Button size="sm" variant="signal" onClick={() => decide("accepted")}>
          Accept
        </Button>
        <Button size="sm" variant="outline" onClick={() => decide("declined")}>
          Decline
        </Button>
      </div>
    </div>
  )
}
