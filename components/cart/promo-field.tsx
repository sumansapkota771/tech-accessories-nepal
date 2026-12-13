"use client"

import { useState } from "react"
import { CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Quote } from "@/lib/types"
import { formatNPR } from "@/lib/currency"

export function PromoField({
  code,
  onChange,
  quote,
  loading,
}: {
  code: string
  onChange: (code: string) => void
  quote: Quote | null
  loading: boolean
}) {
  const [draft, setDraft] = useState("")
  const applied = Boolean(code && quote?.promo_code && !quote.promo_error)
  const apply = () => draft.trim() && onChange(draft.trim().toUpperCase())

  return (
    <div className="space-y-2.5">
      <Label htmlFor="promo-code" className="t-label text-[var(--ink-2)]">
        Promo Code
      </Label>
      <div className="flex gap-2">
        <Input
          id="promo-code"
          placeholder="Enter code"
          value={code || draft}
          maxLength={40}
          disabled={Boolean(code)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Enter applies the code rather than submitting the checkout form.
            if (e.key === "Enter") {
              e.preventDefault()
              apply()
            }
          }}
          className="h-11 border-[var(--rule)] bg-[var(--paper)] text-sm"
        />
        {code ? (
          <Button
            type="button"
            variant="outline"
            aria-label="Remove promo code"
            className="h-11 w-11 p-0 border-[var(--rule)]"
            onClick={() => {
              setDraft("")
              onChange("")
            }}
          >
            <XCircle className="h-4 w-4 text-[var(--critical)]" />
          </Button>
        ) : (
          <Button type="button" variant="outline" className="h-11 px-4 border-[var(--rule)]" onClick={apply} disabled={!draft.trim()}>
            Apply
          </Button>
        )}
      </div>
      <p role="status" className="text-xs font-medium min-h-4">
        {code && !loading && quote?.promo_error && (
          <span className="flex items-center gap-1 text-[var(--critical)]">
            <XCircle className="h-3 w-3" /> {quote.promo_error}
          </span>
        )}
        {applied && !loading && quote && (
          <span className="flex items-center gap-1 text-[var(--brand-green)]">
            <CheckCircle2 className="h-3 w-3" /> {quote.promo_code} saves you {formatNPR(quote.discount)}
          </span>
        )}
      </p>
    </div>
  )
}
