import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { decodeEsewaCallback, checkEsewaTransaction } from "@/lib/payments/esewa"
import { canCapturePayments, capturePayment } from "@/lib/payments/capture"

export const dynamic = "force-dynamic"

/**
 * eSewa redirects the buyer here with a signed `data` blob. Everything we act
 * on comes from that blob or from eSewa's status API, never the query string.
 */
export async function GET(req: Request) {
  const redirect = (path: string) => NextResponse.redirect(new URL(path, req.url))
  const data = new URL(req.url).searchParams.get("data")
  const callback = data && canCapturePayments() ? decodeEsewaCallback(data) : null
  if (!callback) return redirect("/account/orders?payment=failed")

  const orderId = callback.transactionUuid.slice(0, 36)
  const supabase = await createServiceClient()
  const { data: order } = await supabase.from("orders").select("id, total_amount").eq("id", orderId).single()
  if (!order) return redirect("/account/orders?payment=failed")

  const lookup = await checkEsewaTransaction({
    transactionUuid: callback.transactionUuid,
    totalAmount: Number(order.total_amount),
  })
  if (!lookup.verified) return redirect(`/orders/${orderId}?payment=failed`)

  const result = await capturePayment({
    orderId,
    provider: "esewa",
    providerReference: lookup.referenceId || callback.transactionCode || callback.transactionUuid,
    amount: lookup.amount,
    idempotencyKey: `pay:esewa:${callback.transactionUuid}`,
  })
  if (!result.success) console.error("eSewa capture failed", orderId, result.error)

  return redirect(`/orders/${orderId}?payment=${result.success ? "success" : "review"}`)
}
