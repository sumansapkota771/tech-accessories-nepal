import { notFound, redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { OrderDetails } from "@/components/orders/order-details"
import { TransactionBanner } from "@/components/orders/transaction-banner"
import { createClient } from "@/lib/supabase/server"
import { getOrderThreads, type ChatRole } from "@/lib/actions/messages"

interface OrderPageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ payment?: string }>
}

export default async function OrderPage({ params, searchParams }: OrderPageProps) {
  const { id } = await params
  const { payment } = await searchParams
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/auth/login?redirect=/orders/${id}`)
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (
        *,
        products (
          id,
          name,
          image_url,
          price
        )
      ),
      suborders (
        id,
        vendor_id,
        status,
        subtotal,
        delivery_charge,
        delivered_at,
        updated_at,
        estimated_delivery_time,
        tracking_number,
        vendors (
          store_name,
          slug
        )
      )
    `)
    .eq("id", id)
    .single()

  if (error || !order) {
    notFound()
  }

  // Resolve the viewer's relationship to this order.
  let role: ChatRole | null = order.user_id === user.id ? "buyer" : null

  if (!role) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role === "admin") {
      role = "admin"
    } else {
      const { data: vendor } = await supabase.from("vendors").select("id").eq("user_id", user.id).maybeSingle()
      if (vendor) {
        const isParticipant = (order.suborders || []).some(
          (s: { vendor_id: string }) => s.vendor_id === vendor.id,
        )
        if (isParticipant) role = "vendor"
      }
    }
  }

  if (!role) {
    notFound()
  }

  const threads = await getOrderThreads(id)
  const { data: returns } = await supabase.from("return_requests").select("*").eq("order_id", id)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)]">
      <Header />
      <main className="flex-1">
        {payment ? (
          <TransactionBanner
            outcome={
              // The query string is only a hint; "success" needs the order to say so too.
              payment === "success" && order.payment_status === "paid"
                ? "success"
                : payment === "failed" || payment === "review"
                  ? payment
                  : null
            }
          />
        ) : null}
        <OrderDetails order={order} viewerRole={role} chatThreads={threads} returns={returns ?? []} />
      </main>
      <Footer />
    </div>
  )
}
