"use client"

import { useCallback, useEffect, useState } from "react"
import { getCartQuote } from "@/lib/actions/checkout"
import type { DeliveryMethod, Quote } from "@/lib/types"

const PROMO_KEY = "tan:promo"

/** The promo code entered on the cart page follows the buyer to checkout. */
export function usePromoCode() {
  const [code, setCode] = useState("")

  useEffect(() => {
    setCode(sessionStorage.getItem(PROMO_KEY) ?? "")
  }, [])

  const update = useCallback((next: string) => {
    if (next) sessionStorage.setItem(PROMO_KEY, next)
    else sessionStorage.removeItem(PROMO_KEY)
    setCode(next)
  }, [])

  return [code, update] as const
}

/** Server-priced totals, refreshed when the cart, delivery method or code changes. */
export function useQuote(deliveryMethod: DeliveryMethod, promoCode: string, cartKey: string) {
  const [state, setState] = useState<{ quote: Quote | null; error: string | null; loading: boolean }>({
    quote: null,
    error: null,
    loading: true,
  })

  useEffect(() => {
    let stale = false
    setState((previous) => ({ ...previous, loading: true }))
    getCartQuote(deliveryMethod, promoCode)
      .then(({ quote, error }) => {
        if (!stale) setState({ quote: quote ?? null, error: error ?? null, loading: false })
      })
      .catch(() => {
        if (!stale) setState({ quote: null, error: "Could not calculate your total.", loading: false })
      })
    return () => {
      stale = true
    }
  }, [deliveryMethod, promoCode, cartKey])

  return state
}
