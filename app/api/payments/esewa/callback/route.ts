import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { verifyEsewaCallback, verifyEsewaTransactionServerSide } from "@/lib/payments/esewa"
import { capturePayment } from "@/lib/payments/capture"

export const dynamic = "force-dynamic"

/**
 * eSewa redirects the buyer's browser here after a payment attempt.
 * The `data` query param is a signed JSON blob which we verify. We then
 * cross-check the transaction server-to-server with eSewa before capturing.
 * Never trust the raw query string for order/amount decisions.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const data = url.searchParams.get("data")
  const orderId = url.searchParams.get("order_id")
  const transactionUuid = url.searchParams.get("uuid")

  const failUrl = orderId ? `/orders/${orderId}?payment=failed` : "/orders?payment=failed"

  if (!data || !orderId || !transactionUuid) {
    return NextResponse.redirect(new URL(failUrl, req.url))
  }

  const verified = verifyEsewaCallback({ data })
  if (!verified.valid || verified.transactionUuid !== transactionUuid) {
    return NextResponse.redirect(new URL(failUrl, req.url))
  }

  const supabase = await createServerClient()
  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, payment_status")
    .eq("id", orderId)
    .single()

  if (!order || order.payment_status === "paid") {
    return NextResponse.redirect(new URL(orderId ? `/orders/${orderId}?payment=success` : "/orders?payment=success", req.url))
  }

  const serverSide = await verifyEsewaTransactionServerSide({
    transactionUuid,
    referenceId: verified.referenceId || "",
    totalAmount: String(order.total_amount),
  })

  if (!serverSide.verified) {
    return NextResponse.redirect(new URL(`/orders/${orderId}?payment=failed`, req.url))
  }

  await capturePayment({
    orderId,
    provider: "esewa",
    providerReference: verified.referenceId || transactionUuid,
    amount: Number(order.total_amount),
    idempotencyKey: `pay:esewa:${orderId}:${transactionUuid}`,
    providerPayload: { transaction_uuid: transactionUuid },
  })

  return NextResponse.redirect(new URL(`/orders/${orderId}?payment=success`, req.url))
}
