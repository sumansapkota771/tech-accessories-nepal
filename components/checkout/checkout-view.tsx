"use client"

import { useState } from "react"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { CheckoutSummary } from "@/components/checkout/checkout-summary"
import type { User } from "@supabase/supabase-js"
import type { CartItem } from "@/lib/types"
import type { AvailableProvider } from "@/lib/actions/payments"

export function CheckoutView({
  user,
  items,
  providers,
}: {
  user: User
  items: CartItem[]
  providers: AvailableProvider[]
}) {
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express" | "self_pickup">("standard")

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
        />
      </div>

      {/* Right: Order Summary */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <CheckoutSummary items={items} deliveryMethod={deliveryMethod} />
      </div>
    </div>
  )
}
