import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { verifyStripeWebhook, getStripeConfig } from "@/lib/payments/stripe"
import { capturePayment } from "@/lib/payments/capture"

export const dynamic = "force-dynamic"

interface StripePaymentIntentSucceeded {
  id: string
  object: "payment_intent"
  client_secret?: string
  metadata?: { order_id?: string }
  amount_received?: number
  currency?: string
}

/**
 * Stripe webhook (server-to-server). Verifies the Stripe-Signature header
 * before acting. Handles payment_intent.succeeded to capture the payment.
 */
export async function POST(req: Request) {
  const { enabled } = getStripeConfig()
  if (!enabled) return new NextResponse("Stripe not configured", { status: 404 })

  const rawBody = await req.text()
  const signature = req.headers.get("stripe-signature")

  const event = await verifyStripeWebhook(rawBody, signature)
  if (!event) {
    return new NextResponse("Invalid signature", { status: 400 })
  }

  if (event.type === "payment_intent.succeeded") {
    const intent = (event.data as { object?: StripePaymentIntentSucceeded })?.object as
      | StripePaymentIntentSucceeded
      | undefined
    if (!intent?.id) return new NextResponse("No intent data", { status: 400 })
    const orderId = intent.metadata?.order_id
    if (!orderId) return new NextResponse("No order_id in metadata", { status: 400 })

    const supabase = await createServerClient()
    const { data: order } = await supabase
      .from("orders")
      .select("id, user_id, total_amount, payment_status")
      .eq("id", orderId)
      .single()

    if (!order) return new NextResponse("Order not found", { status: 404 })
    if (order.payment_status === "paid") return new NextResponse("OK", { status: 200 })

    const result = await capturePayment({
      orderId,
      provider: "stripe",
      providerReference: intent.id,
      amount: (intent.amount_received ?? 0) / 100,
      idempotencyKey: `pay:stripe:${orderId}:${intent.id}`,
      providerPayload: { id: intent.id, currency: intent.currency },
    })

    if (!result.success && !result.alreadyCaptured) {
      return new NextResponse(result.error || "Capture failed", { status: 500 })
    }
  }

  return new NextResponse("OK", { status: 200 })
}
