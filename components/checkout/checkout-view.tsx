"use client"

import { useEffect, useState } from "react"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { CheckoutSummary } from "@/components/checkout/checkout-summary"
import { PromoField } from "@/components/cart/promo-field"
import { usePromoCode, useQuote } from "@/hooks/use-quote"
import { track } from "@/lib/analytics"
import type { User } from "@supabase/supabase-js"
import type { Address, CartItem, DeliveryMethod } from "@/lib/types"
import type { AvailableProvider } from "@/lib/actions/payments"

export function CheckoutView({
  user,
  items,
  providers,
  addresses,
}: {
  user: User
  items: CartItem[]
  providers: AvailableProvider[]
  addresses: Address[]
}) {
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("standard")
  const [promoCode, setPromoCode] = usePromoCode()
  // The cart is fixed for the life of this page; placing the order empties it,
  // so the quote must not be keyed on anything that changes afterwards.
  const { quote, loading } = useQuote(deliveryMethod, promoCode, "checkout")

  useEffect(() => {
    track("begin_checkout", { currency: "NPR" })
  }, [])

  return (
    <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      {/* Left: Checkout Form */}
      <div className="lg:col-span-7">
        <CheckoutForm
          user={user}
          items={items}
          deliveryMethod={deliveryMethod}
          onDeliveryMethodChange={setDeliveryMethod}
          providers={providers}
          addresses={addresses}
          promoCode={promoCode}
          promoError={quote?.promo_error ?? null}
          onPromoConsumed={() => sessionStorage.removeItem("tan:promo")}
        />
      </div>

      {/* Right: Order Summary */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <CheckoutSummary
          items={items}
          quote={quote}
          loading={loading}
          promo={<PromoField code={promoCode} onChange={setPromoCode} quote={quote} loading={loading} />}
        />
      </div>
    </div>
  )
}
