import { redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { CheckoutSummary } from "@/components/checkout/checkout-summary"
import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Checkout â€” Tech Accessories Nepal",
  description: "Complete your order. Secure checkout with cash on delivery across Nepal.",
}

export default async function CheckoutPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/checkout")
  }

  const { data: cartItems, error } = await supabase
    .from("cart_items")
    .select(`
      *,
      products (
        id,
        name,
        price,
        image_url,
        stock_quantity,
        is_active,
        vendor_id,
        vendors (
          id,
          store_name
        )
      )
    `)
    .eq("user_id", user.id)

  if (error || !cartItems || cartItems.length === 0) {
    redirect("/cart")
  }

  // Filter active products
  const activeCartItems = cartItems.filter((item) => item.products?.is_active)

  if (activeCartItems.length === 0) {
    redirect("/cart")
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-10 lg:py-16">
          {/* Page Header */}
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Secure Checkout</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              Complete Your Order
            </h1>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Left: Checkout Form */}
            <div className="lg:col-span-7">
              <CheckoutForm user={user} items={activeCartItems} />
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <CheckoutSummary items={activeCartItems} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
