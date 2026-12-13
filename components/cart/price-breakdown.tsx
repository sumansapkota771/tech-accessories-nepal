import type { Quote } from "@/lib/types"
import { formatNPR } from "@/lib/currency"

export function PriceBreakdown({ quote, loading, itemCount }: { quote: Quote | null; loading: boolean; itemCount?: number }) {
  if (!quote) {
    return (
      <p className="t-meta text-[var(--ink-3)]" role="status">
        {loading ? "Calculating your total…" : "Total unavailable."}
      </p>
    )
  }

  const row = "flex justify-between t-meta text-[var(--ink-2)]"
  return (
    <div className={loading ? "space-y-3 opacity-60" : "space-y-3"} aria-busy={loading}>
      <div className={row}>
        <span>Subtotal{itemCount ? ` (${itemCount} ${itemCount === 1 ? "item" : "items"})` : ""}</span>
        <span className="text-[var(--ink)] font-medium">{formatNPR(quote.subtotal)}</span>
      </div>
      {quote.discount > 0 && (
        <div className="flex justify-between t-meta text-[var(--brand-green)]">
          <span>Promo discount</span>
          <span className="font-semibold">- {formatNPR(quote.discount)}</span>
        </div>
      )}
      <div className={row}>
        <span>Shipping</span>
        <span className="text-[var(--ink)] font-medium">{quote.shipping === 0 ? "Free" : formatNPR(quote.shipping)}</span>
      </div>
      <div className={row}>
        <span>Tax (VAT 13%)</span>
        <span className="text-[var(--ink)] font-medium">{formatNPR(quote.tax)}</span>
      </div>
      <div className="h-px bg-[var(--rule)]" />
      <div className="flex justify-between items-baseline pt-1">
        <span className="font-semibold text-[var(--ink)]">Total</span>
        <span className="font-display text-2xl font-bold text-[var(--ink)]">{formatNPR(quote.total)}</span>
      </div>
    </div>
  )
}
