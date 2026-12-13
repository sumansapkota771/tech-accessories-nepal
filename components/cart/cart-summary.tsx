"use client"

import { Button } from "@/components/ui/button"
import { ShoppingBag, Store } from "lucide-react"
import { useRouter } from "next/navigation"
import type { CartItem } from "@/lib/types"
import { PromoField } from "@/components/cart/promo-field"
import { PriceBreakdown } from "@/components/cart/price-breakdown"
import { usePromoCode, useQuote } from "@/hooks/use-quote"

interface CartSummaryProps {
  items: CartItem[]
}

export function CartSummary({ items }: CartSummaryProps) {
  const router = useRouter()
  const [promoCode, setPromoCode] = usePromoCode()
  const { quote, error, loading } = useQuote(
    "standard",
    promoCode,
    items.map((item) => `${item.id}:${item.quantity}`).join(),
  )
  const sellerCount = new Set(items.map((item) => item.products?.vendor_id)).size
  const handleCheckout = () => router.push("/checkout")

  return (
    <div className="border border-[var(--rule)] rounded-sm bg-[var(--paper-sunk)] p-6 sm:p-8 lg:sticky lg:top-24">
      <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-[var(--rule)]">
        <div className="h-8 w-8 rounded-sm bg-[var(--paper)] border border-[var(--rule)] flex items-center justify-center">
          <ShoppingBag className="h-4 w-4 text-[var(--signal)]" />
        </div>
        <h2 className="text-[0.9375rem] font-bold text-[var(--ink)] tracking-[-0.01em]">Order Summary</h2>
      </div>

      <div className="space-y-6">
        {/* Seller info */}
        {sellerCount > 1 && (
          <div className="flex items-start gap-2 p-3 bg-[var(--paper)] border border-[var(--rule)] rounded-sm">
            <Store className="h-4 w-4 text-[var(--ink-3)] shrink-0 mt-0.5" />
            <span className="t-meta text-[var(--ink-2)]">
              Items from {sellerCount} different sellers — shipping calculated separately per seller
            </span>
          </div>
        )}

        <PromoField code={promoCode} onChange={setPromoCode} quote={quote} loading={loading} />

        <div className="h-px bg-[var(--rule)]" />

        <PriceBreakdown quote={quote} loading={loading} itemCount={items.length} />
        {error && <p className="t-meta text-[var(--critical)]">{error}</p>}

        <div className="pt-3 space-y-4">
          <Button onClick={handleCheckout} className="w-full h-12 font-semibold text-sm tracking-wide shadow-sm hover:shadow-md transition-all hover:scale-[1.01] active:scale-100" size="lg" variant="signal">
            Proceed to Checkout
          </Button>

          <div className="flex flex-col gap-3 items-center text-center pt-2">
            <div className="flex items-center gap-4 text-[var(--ink-3)]">
              <div className="flex items-center gap-1.5">
                <svg className="h-3.5 w-3.5 text-[var(--brand-green)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-[0.6875rem] font-bold uppercase tracking-[0.08em]">SSL Secure</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[var(--rule-strong)]" />
              <div className="flex items-center gap-1.5">
                <svg className="h-3.5 w-3.5 text-[var(--brand-green)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-[0.6875rem] font-bold uppercase tracking-[0.08em]">7-Day Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
