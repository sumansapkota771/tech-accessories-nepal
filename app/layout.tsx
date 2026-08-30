import type React from "react"
import type { Metadata, Viewport } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Outfit } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { config as fontAwesomeConfig } from "@fortawesome/fontawesome-svg-core"
import "@fortawesome/fontawesome-svg-core/styles.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { SkipToContent } from "@/components/layout/skip-to-content"
import { RevealObserver } from "@/components/ui/reveal-observer"
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav"
import { Suspense } from "react"

// We import the CSS ourselves above, so stop the library from injecting its
// own <style> tag at runtime (that both duplicates it and causes a flash of
// oversized icons on first paint under Next.js SSR).
fontAwesomeConfig.autoAddCss = false

// The display voice. Outfit provides a modern, premium e-commerce geometric sans.
const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
})

const DIRECTION_CONTRACT = `<!--
DIRECTION: CATALOGUE
THESIS: A marketplace read as a technical product catalogue. Structure comes from the grid
and hairline rules; it refuses the bordered-card grid and the badge-covered thumbnail that
every accessories store ships.
OWN-WORLD: Ink on neutral paper. Archivo display set flush left at -0.03em over Geist for UI.
Photography floats on a sunk field with no border, shadow or radius. Brand purple is signal
only - primary action, active state, focus, stock.
STORY: The visitor sees the product first, understands what it is in one line, finds the
specification that decides the purchase in seconds, and buys with price, delivery and payment
terms stated plainly.
FIRST VIEWPORT: Full-bleed product image, headline flush left over it, one primary action and
one quiet secondary; a specification strip sitting on the bottom rule.
FORM: Technical product catalogue - first of seven; brief-pinned, concept seed returned no hand.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the
verdict, DESIGN.md, and every shipping raster carrying its provenance.
-->`

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Tech Accessories Nepal - Premium Tech Accessories Store",
    template: "%s | Tech Accessories Nepal",
  },
  description:
    "Your trusted source for premium tech accessories in Nepal. Phone cases, chargers, headphones, laptop accessories, and more. Quality products, competitive prices.",
  keywords: [
    "tech accessories Nepal",
    "phone cases Nepal",
    "laptop accessories",
    "chargers Nepal",
    "headphones Nepal",
    "gaming accessories",
    "Nepal online store",
  ],
  authors: [{ name: "Tech Accessories Nepal" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Tech Accessories Nepal",
    title: "Tech Accessories Nepal - Premium Tech Accessories Store",
    description:
      "Your trusted source for premium tech accessories in Nepal. Quality products, competitive prices, and excellent customer service.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tech Accessories Nepal",
    description: "Your trusted source for premium tech accessories in Nepal.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfc" },
    { media: "(prefers-color-scheme: dark)", color: "#131418" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable} ${outfit.variable} pb-16 md:pb-0`}>
        {/* The direction contract, emitted as a real HTML comment so it survives the
            production build and can be audited in the shipped markup. */}
        <div hidden dangerouslySetInnerHTML={{ __html: DIRECTION_CONTRACT }} />
        <Suspense fallback={null}>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <SkipToContent />
            {children}
            <MobileBottomNav />
            <RevealObserver />
            <Toaster />
          </ThemeProvider>
        </Suspense>
        <Analytics />
      </body>
    </html>
  )
}
