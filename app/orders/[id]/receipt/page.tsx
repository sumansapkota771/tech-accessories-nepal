import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { Receipt, type ReceiptGroup } from "@/components/orders/receipt"
import { withVariants } from "@/lib/order-utils"

export const metadata: Metadata = { title: "Order Receipt", robots: { index: false, follow: false } }

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function OrderReceiptPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect(`/auth/login?redirect=/orders/${id}/receipt`)

  const { data: order } = await supabase
    .from("orders")
    .select(`
      *,
      order_items ( *, products ( id, name ) ),
      suborders ( id, vendor_id, status, tracking_number, vendors ( store_name ) )
    `)
    .eq("id", id)
    .single()

  if (!order) notFound()

  // Buyer or admin only
  if (order.user_id !== user.id) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (profile?.role !== "admin") notFound()
  }

  const address = (order.shipping_address || {}) as Record<string, string>

  type Item = {
    suborder_id: string | null
    quantity: number
    price: number
    variant_selections: Record<string, string> | null
    products: { name: string } | null
  }
  const items = (order.order_items || []) as Item[]
  const suborders = (order.suborders || []) as {
    id: string
    status: string
    tracking_number: string | null
    vendors: { store_name: string } | null
  }[]

  const groups: ReceiptGroup[] = suborders.map((sub) => ({
    heading: sub.vendors?.store_name || "Seller",
    status: sub.status,
    trackingNumber: sub.tracking_number,
    items: items
      .filter((it) => it.suborder_id === sub.id)
      .map((it) => ({ name: withVariants(it.products?.name || "Item", it.variant_selections), quantity: it.quantity, price: it.price })),
  }))

  const unassigned = items.filter((it) => !it.suborder_id)
  if (unassigned.length > 0) {
    groups.push({
      heading: "Other items",
      items: unassigned.map((it) => ({
        name: withVariants(it.products?.name || "Item", it.variant_selections),
        quantity: it.quantity,
        price: it.price,
      })),
    })
  }

  const totals = [
    { label: "Subtotal", value: order.subtotal || 0 },
    { label: "Shipping", value: order.shipping_cost || 0 },
    { label: "Tax (VAT 13%)", value: order.tax_amount || 0 },
    ...(order.discount_amount > 0
      ? [{ label: "Discount", value: -order.discount_amount, muted: true }]
      : []),
    { label: "Total", value: order.total_amount, strong: true },
  ]

  return (
    <main className="min-h-screen bg-[#f4f4f5] py-8 print:bg-white print:py-0">
      <Receipt
        variant="buyer"
        documentTitle="Receipt"
        reference={order.id.slice(-8).toUpperCase()}
        placedAt={order.created_at}
        billTo={{
          name: address.full_name,
          phone: address.phone,
          address: address.address,
          city: address.city,
          postalCode: address.postal_code,
        }}
        paymentMethod={order.payment_method}
        paymentStatus={order.payment_status}
        deliveryMethod={order.delivery_method}
        groups={groups}
        totals={totals}
      />
    </main>
  )
}
