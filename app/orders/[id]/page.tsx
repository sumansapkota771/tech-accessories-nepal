import { notFound, redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { OrderDetails } from "@/components/orders/order-details"
import { TransactionBanner } from "@/components/orders/transaction-banner"
import { createClient } from "@/lib/supabase/server"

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
    redirect("/auth/login")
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
        tracking_number,
        vendors (
          store_name,
          slug
        )
      )
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (error || !order) {
    notFound()
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {payment ? <TransactionBanner outcome={payment === "success" ? "success" : payment === "failed" ? "failed" : null} /> : null}
        <OrderDetails order={order} />
      </main>
      <Footer />
    </div>
  )
}
