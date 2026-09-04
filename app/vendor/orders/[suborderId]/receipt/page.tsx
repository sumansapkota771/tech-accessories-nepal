import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { Receipt } from "@/components/orders/receipt"

export const metadata: Metadata = { title: "Suborder Receipt", robots: { index: false, follow: false } }

interface PageProps {
  params: Promise<{ suborderId: string }>
}

export default async function VendorReceiptPage({ params }: PageProps) {
  const { suborderId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect(`/auth/login?redirect=/vendor/orders/${suborderId}/receipt`)

  // Auth: the caller must own this suborder's vendor, or be an admin.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  const isAdmin = profile?.role === "admin"

  const { data: myVendor } = await supabase.from("vendors").select("id").eq("user_id", user.id).maybeSingle()

  // Fetch the full record. Prefer a service client because a vendor cannot read
  // the parent order row under RLS; fall back to the user client if the service
  // key is not configured.
  const selectShape = `
    *,
    vendors ( store_name, user_id ),
    orders ( id, created_at, shipping_address, payment_method, payment_status, delivery_method ),
    order_items ( quantity, price, products ( name ) )
  `
  let db = supabase
  try {
    db = (await createServiceClient()) as unknown as typeof supabase
  } catch {
    // service key not set — user client will still work for admins
  }
  const { data: suborder } = await db
    .from("suborders")
    .select(selectShape)
    .eq("id", suborderId)
    .maybeSingle()

  if (!suborder || !suborder.orders) notFound()

  const vendor = suborder.vendors as { store_name: string; user_id: string | null } | null
  const isOwner = myVendor?.id === suborder.vendor_id
  if (!isOwner && !isAdmin) notFound()

  const order = suborder.orders as {
    id: string
    created_at: string
    shipping_address: Record<string, string>
    payment_method: string | null
    payment_status: string
    delivery_method: string | null
  }
  const address = order.shipping_address || {}
  const items = (suborder.order_items || []) as { quantity: number; price: number; products: { name: string } | null }[]

  const netEarnings =
    Number(suborder.subtotal) - Number(suborder.commission_amount) + Number(suborder.delivery_charge)

  return (
    <main className="min-h-screen bg-[#f4f4f5] py-8 print:bg-white print:py-0">
      <Receipt
        variant="vendor"
        storeName={vendor?.store_name}
        documentTitle="Seller Receipt"
        reference={`${order.id.slice(-8).toUpperCase()}-${suborderId.slice(-4).toUpperCase()}`}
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
        groups={[
          {
            heading: "Items in this suborder",
            status: suborder.status,
            trackingNumber: suborder.tracking_number,
            items: items.map((it) => ({
              name: it.products?.name || "Item",
              quantity: it.quantity,
              price: it.price,
            })),
          },
        ]}
        totals={[
          { label: "Items subtotal", value: Number(suborder.subtotal) },
          { label: "Delivery charge", value: Number(suborder.delivery_charge) },
          { label: "Gross", value: Number(suborder.subtotal) + Number(suborder.delivery_charge), strong: true },
        ]}
        payout={[
          { label: "Items subtotal", value: Number(suborder.subtotal) },
          {
            label: `Platform commission (${Number(suborder.commission_rate)}%)`,
            value: -Number(suborder.commission_amount),
          },
          { label: "Delivery charge", value: Number(suborder.delivery_charge) },
          { label: "Net payout", value: netEarnings, strong: true },
        ]}
      />
    </main>
  )
}
