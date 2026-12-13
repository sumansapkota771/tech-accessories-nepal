import { CheckCircle2, XCircle } from "lucide-react"

interface TransactionBannerProps {
  outcome: "success" | "failed" | "review" | null
}

export function TransactionBanner({ outcome }: TransactionBannerProps) {
  if (!outcome) return null

  if (outcome === "success") {
    return (
      <div className="shell py-4">
        <div className="flex items-center gap-3 p-4 rounded-sm border border-[var(--success)]/30 bg-[var(--success)]/10">
          <CheckCircle2 className="h-5 w-5 text-[var(--success)] shrink-0" strokeWidth={1.5} />
          <div>
            <p className="t-label text-[var(--success)] font-semibold">Payment received</p>
            <p className="t-meta text-[var(--ink-2)] mt-0.5">
              Your payment was confirmed. Your order is now being processed by the sellers.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const review = outcome === "review"
  return (
    <div className="shell py-4">
      <div className="flex items-center gap-3 p-4 rounded-sm border border-[var(--critical)]/30 bg-[var(--critical)]/10">
        <XCircle className="h-5 w-5 text-[var(--critical)] shrink-0" strokeWidth={1.5} />
        <div>
          <p className="t-label text-[var(--critical)] font-semibold">
            {review ? "Payment needs checking" : "Payment not completed"}
          </p>
          <p className="t-meta text-[var(--ink-2)] mt-0.5">
            {review
              ? "The gateway reported your payment, but we could not record it. Please don't pay again. Contact support with your order number."
              : "We could not confirm your payment. If money left your account, contact support before paying again."}
          </p>
        </div>
      </div>
    </div>
  )
}
