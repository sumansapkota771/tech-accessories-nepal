import { Suspense } from "react"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { CartContent } from "@/components/cart/cart-content"
import { CartSkeleton } from "@/components/cart/cart-skeleton"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Shopping Cart",
  description: "Review your items and proceed to checkout at Tech Accessories Nepal.",
  alternates: { canonical: getCanonicalUrl("/cart") },
}

export default function CartPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Your Selection</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-3">Shopping Bag</h1>
            <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">Review your selected items before proceeding to secure checkout.</p>
          </div>

          <Suspense fallback={<CartSkeleton />}>
            <CartContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  )
}
