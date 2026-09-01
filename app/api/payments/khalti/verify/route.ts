import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { verifyKhalti } from "@/lib/payments/khalti"
import { capturePayment } from "@/lib/payments/capture"

export const dynamic = "force-dynamic"

/**
 * Khalti redirects the buyer's browser here after payment with a `pidx` query
 * param. We verify the payment server-to-server with Khalti's lookup API, then
 * capture idempotently. The pidx is authoritative; never trust other query
 * params for order/amount decisions.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const pidx = url.searchParams.get("pidx")
  const orderId = url.searchParams.get("order_id")
  const idempotency = url.searchParams.get("idempotency")

  const failUrl = orderId ? `/orders/${orderId}?payment=failed` : "/orders?payment=failed"

  if (!pidx || !orderId) {
    return NextResponse.redirect(new URL(failUrl, req.url))
  }

  const supabase = await createServerClient()
  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, payment_status")
    .eq("id", orderId)
    .single()

  if (!order) {
    return NextResponse.redirect(new URL(failUrl, req.url))
  }
  if (order.payment_status === "paid") {
    return NextResponse.redirect(new URL(`/orders/${orderId}?payment=success`, req.url))
  }

  const khalti = await verifyKhalti(pidx)
  if (!khalti.success) {
    return NextResponse.redirect(new URL(`/orders/${orderId}?payment=failed`, req.url))
  }

  await capturePayment({
    orderId,
    provider: "khalti",
    providerReference: khalti.transactionId || pidx,
    amount: Number(order.total_amount),
    idempotencyKey: idempotency || `pay:khalti:${orderId}:${pidx}`,
    providerPayload: { pidx },
  })

  return NextResponse.redirect(new URL(`/orders/${orderId}?payment=success`, req.url))
}
