import { createServiceClient } from "@/lib/supabase/service"

export type PaymentProvider = "cod" | "esewa" | "khalti" | "stripe"

/**
 * Online payments can only be marked paid with the service role key, so they
 * must not be offered without it: the buyer would pay and the order would stay
 * unpaid.
 */
export function canCapturePayments() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
}

interface CapturePaymentInput {
  orderId: string
  provider: PaymentProvider
  /** Unique per gateway transaction, taken from the gateway's own response. */
  providerReference: string
  /** The amount the gateway says was paid (NPR). Never pass the order total. */
  amount: number
  idempotencyKey: string
}

export interface CaptureResult {
  success: boolean
  error?: string
}

/**
 * Mark an order paid after the gateway has confirmed the transaction.
 * Safe to call again for the same transaction (duplicate callbacks).
 */
export async function capturePayment(input: CapturePaymentInput): Promise<CaptureResult> {
  const { orderId, provider, providerReference, amount, idempotencyKey } = input
  const supabase = await createServiceClient()

  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, status, payment_status")
    .eq("id", orderId)
    .single()

  if (!order) return { success: false, error: "Order not found" }
  if (Math.round(Number(order.total_amount) * 100) !== Math.round(amount * 100)) {
    return { success: false, error: "Payment amount does not match order total" }
  }

  const { data: used } = await supabase
    .from("payments")
    .select("id, order_id, status")
    .eq("provider", provider)
    .eq("provider_reference", providerReference)
    .maybeSingle()

  if (used && used.order_id !== orderId) {
    return { success: false, error: "This transaction belongs to another order" }
  }
  if (used?.status === "paid") return { success: true }
  if (order.payment_status === "paid") return { success: true }

  const now = new Date().toISOString()
  const paid = {
    status: "paid",
    provider_reference: providerReference,
    paid_at: now,
    error_message: null,
    updated_at: now,
  }

  let paymentId = used?.id
  if (!paymentId) {
    const { data: pending } = await supabase
      .from("payments")
      .select("id")
      .eq("order_id", orderId)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle()
    paymentId = pending?.id
  }

  const { error: paymentError } = paymentId
    ? await supabase.from("payments").update(paid).eq("id", paymentId)
    : await supabase
        .from("payments")
        .insert({ ...paid, order_id: orderId, user_id: order.user_id, provider, amount, idempotency_key: idempotencyKey })

  if (paymentError) return { success: false, error: "Failed to record payment" }

  // A retry after a failed attempt must still be able to pay the order.
  const { error: orderError } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      ...(order.status === "pending" ? { status: "confirmed" } : {}),
      updated_at: now,
    })
    .eq("id", orderId)
    .in("payment_status", ["pending", "processing", "failed", "cancelled"])

  if (orderError) return { success: false, error: "Failed to update order payment status" }

  await supabase.from("order_events").insert({
    order_id: orderId,
    event_type: "payment_received",
    new_status: order.status === "pending" ? "confirmed" : order.status,
    actor_id: order.user_id,
    notes: `Payment received via ${provider} (${providerReference})`,
    metadata: { provider, provider_reference: providerReference, amount },
  })

  // Money arrived for an order that was cancelled in the meantime: queue a refund.
  if (order.status === "cancelled") {
    await supabase.from("return_requests").insert({
      order_id: orderId,
      user_id: order.user_id,
      kind: "cancellation",
      reason: "Paid after cancellation",
      refund_amount: order.total_amount,
    })
  }

  return { success: true }
}

export async function failPayment(idempotencyKey: string, errorMessage: string): Promise<void> {
  const supabase = await createServiceClient()
  await supabase
    .from("payments")
    .update({ status: "failed", error_message: errorMessage.slice(0, 500), updated_at: new Date().toISOString() })
    .eq("idempotency_key", idempotencyKey)
}
