import { redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { CheckoutView } from "@/components/checkout/checkout-view"
import { ResendVerification } from "@/components/auth/resend-verification"
import { createClient } from "@/lib/supabase/server"
import { getAvailablePaymentProviders } from "@/lib/actions/payments"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your order. Secure checkout with cash on delivery across Nepal.",
  alternates: { canonical: getCanonicalUrl("/checkout") },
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
        original_price,
        image_url,
        stock_quantity,
        is_active,
        vendor_id,
        vendors (
          id,
          store_name,
          delivery_charge,
          free_delivery_threshold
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

  const providers = await getAvailablePaymentProviders()
  const { data: addresses } = await supabase
    .from("addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })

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

          <div>
            {user.email_confirmed_at ? (
              <CheckoutView user={user} items={activeCartItems} providers={providers} addresses={addresses ?? []} />
            ) : (
              <div className="max-w-md mx-auto space-y-4 text-center">
                <h2 className="font-display text-xl font-bold">Verify your email to check out</h2>
                <p className="t-body text-sm text-[var(--ink-2)]">
                  We sent a confirmation link to {user.email}. Open it, then reload this page.
                </p>
                <ResendVerification email={user.email} />
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
