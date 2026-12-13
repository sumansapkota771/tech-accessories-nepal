import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyKhalti } from "@/lib/payments/khalti"
import { canCapturePayments, capturePayment } from "@/lib/payments/capture"

export const dynamic = "force-dynamic"

/**
 * Khalti redirects the buyer here with a pidx. The order it pays for is the one
 * we stored at initiation; the amount is what Khalti's lookup reports.
 */
export async function GET(req: Request) {
  const redirect = (path: string) => NextResponse.redirect(new URL(path, req.url))
  const pidx = new URL(req.url).searchParams.get("pidx")
  if (!pidx || !canCapturePayments()) return redirect("/account/orders?payment=failed")

  const supabase = await createServiceClient()
  const { data: payment } = await supabase
    .from("payments")
    .select("order_id, idempotency_key")
    .eq("provider", "khalti")
    .eq("provider_reference", pidx)
    .maybeSingle()
  if (!payment) return redirect("/account/orders?payment=failed")

  const lookup = await verifyKhalti(pidx)
  if (!lookup.success) return redirect(`/orders/${payment.order_id}?payment=failed`)

  const result = await capturePayment({
    orderId: payment.order_id,
    provider: "khalti",
    providerReference: pidx,
    amount: lookup.amount,
    idempotencyKey: payment.idempotency_key,
  })
  if (!result.success) console.error("Khalti capture failed", payment.order_id, result.error)

  return redirect(`/orders/${payment.order_id}?payment=${result.success ? "success" : "review"}`)
}
