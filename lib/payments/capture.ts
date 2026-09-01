import { createServiceClient } from "@/lib/supabase/service"

export type PaymentProvider = "cod" | "esewa" | "khalti" | "stripe"
export type PaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled" | "refunded" | "partially_refunded"

export type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>

interface CapturePaymentInput {
  orderId: string
  provider: PaymentProvider
  // Verified provider reference (transaction id), from the provider's own
  // server-side response / webhook — never from the client.
  providerReference: string
  amount: number
  idempotencyKey: string
  actorUserId?: string | null
  providerPayload?: Record<string, unknown> | null
}

export interface CaptureResult {
  success: boolean
  alreadyCaptured?: boolean
  error?: string
}

/**
 * Securely mark an order + payment as paid, after server-side verification of
 * the transaction. Never call this directly from data supplied by the client;
 * verify the amount and provider reference against the gateway first.
 *
 * Runs through the service-role client specifically so that marking an order
 * as paid NEVER depends on the caller's own RLS privileges (users must not be
 * able to flip their own payment_status through the client). Idempotent:
 * repeated captures with the same reference are safe, guarding against
 * duplicate webhook callbacks.
 */
export async function capturePayment(input: CapturePaymentInput): Promise<CaptureResult> {
  const { orderId, provider, providerReference, amount, idempotencyKey, actorUserId, providerPayload } = input

  const supabase = await createServiceClient()

  // Load the order with its existing payment status.
  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, payment_status")
    .eq("id", orderId)
    .single()

  if (!order) return { success: false, error: "Order not found" }

  // Amount verification — the core anti-fraud check.
  if (Math.round(Number(order.total_amount) * 100) !== Math.round(amount * 100)) {
    return { success: false, error: "Payment amount does not match order total" }
  }

  // Idempotency: if this payment is already paid, return success without
  // changing anything (safe re-entry from duplicate callbacks).
  const { data: existingPayment } = await supabase
    .from("payments")
    .select("id, status")
    .eq("order_id", orderId)
    .eq("provider", provider)
    .eq("provider_reference", providerReference)
    .maybeSingle()

  if (existingPayment) {
    if (existingPayment.status === "paid") return { success: true, alreadyCaptured: true }
    if (existingPayment.status === "refunded" || existingPayment.status === "partially_refunded") {
      return { success: false, error: "Payment has already been refunded" }
    }
  }

  if (order.payment_status === "paid") {
    return { success: true, alreadyCaptured: true }
  }

  // Atomically flip the payment to paid and sync the order.
  const now = new Date().toISOString()
  const { data: paymentRow } = await supabase
    .from("payments")
    .select("id")
    .eq("order_id", orderId)
    .eq("provider", provider)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle()

  const paymentRowId = existingPayment?.id ?? paymentRow?.id
  if (!paymentRowId) {
    // No pending payment record was created (e.g. legacy/COD) — create one so
    // the order_paid record is complete, then mark it paid.
    const { data: created } = await supabase
      .from("payments")
      .insert({
        order_id: orderId,
        user_id: order.user_id,
        provider,
        amount,
        status: "paid",
        provider_reference: providerReference,
        provider_payload: providerPayload ?? null,
        idempotency_key: idempotencyKey,
        paid_at: now,
        updated_at: now,
      })
      .select("id")
      .single()
    if (!created) return { success: false, error: "Failed to record payment" }

    await supabase
      .from("orders")
      .update({ payment_status: "paid", status: "confirmed", updated_at: now })
      .eq("id", orderId)
      .in("payment_status", ["pending", "processing"])

    await recordOrderEvent(supabase, {
      orderId,
      provider,
      providerReference,
      amount,
      actorUserId: actorUserId ?? order.user_id,
    })
    return { success: true }
  }

  const { error: payErr } = await supabase
    .from("payments")
    .update({
      status: "paid",
      provider_reference: providerReference,
      provider_payload: providerPayload ?? null,
      paid_at: now,
      error_message: null,
      updated_at: now,
    })
    .eq("id", paymentRowId)

  if (payErr) return { success: false, error: "Failed to update payment record" }

  const { error: orderErr } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      status: "confirmed",
      updated_at: now,
    })
    .eq("id", orderId)
    .in("payment_status", ["pending", "processing"])

  if (orderErr) return { success: false, error: "Failed to update order payment status" }

  await recordOrderEvent(supabase, {
    orderId,
    provider,
    providerReference,
    amount,
    actorUserId: actorUserId ?? order.user_id,
  })

  return { success: true }
}

async function recordOrderEvent(
  supabase: ServiceClient,
  args: { orderId: string; provider: string; providerReference: string; amount: number; actorUserId: string },
) {
  await supabase.from("order_events").insert({
    order_id: args.orderId,
    event_type: "payment_received",
    new_status: "confirmed",
    actor_id: args.actorUserId,
    notes: `Payment received via ${args.provider} (${args.providerReference})`,
    metadata: { provider: args.provider, provider_reference: args.providerReference, amount: args.amount },
  })
}

/**
 * Mark a payment + order as failed (e.g. provider returned an error). Runs via
 * the service-role client so it is never callable through a user's RLS context.
 */
export async function failPayment(
  orderId: string,
  provider: PaymentProvider,
  idempotencyKey: string,
  errorMessage: string,
): Promise<void> {
  const supabase = await createServiceClient()
  await supabase
    .from("payments")
    .update({ status: "failed", error_message: errorMessage.slice(0, 500), updated_at: new Date().toISOString() })
    .eq("order_id", orderId)
    .eq("provider", provider)
    .eq("idempotency_key", idempotencyKey)

  await supabase
    .from("orders")
    .update({ payment_status: "failed", updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("payment_status", "pending")
}
