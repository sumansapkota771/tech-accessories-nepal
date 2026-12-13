"use server"

import { requireAuth } from "@/lib/auth"
import { createServerClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { getEsewaConfig, buildEsewaPaymentPayload } from "@/lib/payments/esewa"
import { getKhaltiConfig, initiateKhalti } from "@/lib/payments/khalti"
import { canCapturePayments, failPayment } from "@/lib/payments/capture"
import { SITE_URL } from "@/lib/site-config"

export interface AvailableProvider {
  value: "cod" | "esewa" | "khalti"
  label: string
  enabled: boolean
}

/** COD always; online providers only when they can actually complete. */
export async function getAvailablePaymentProviders(): Promise<AvailableProvider[]> {
  const online = canCapturePayments()
  const providers: AvailableProvider[] = [
    { value: "cod", label: "Cash on Delivery", enabled: true },
    { value: "esewa", label: "eSewa", enabled: online && getEsewaConfig().enabled },
    { value: "khalti", label: "Khalti", enabled: online && getKhaltiConfig().enabled },
  ]
  return providers.filter((provider) => provider.enabled)
}

export interface InitiatePaymentResult {
  success: boolean
  error?: string
  redirectUrl?: string
  // eSewa needs a signed form POSTed from the browser.
  esewaForm?: { endpoint: string; fields: Record<string, string> }
}

/** Start (or retry) online payment for one of the signed-in buyer's orders. */
export async function initiatePayment(orderId: string, provider: string): Promise<InitiatePaymentResult> {
  let user
  try {
    user = await requireAuth()
  } catch {
    return { success: false, error: "Please sign in again." }
  }

  const available = await getAvailablePaymentProviders()
  if (provider === "cod" || !available.some((p) => p.value === provider)) {
    return { success: false, error: "This payment method is not available" }
  }

  const supabase = await createServerClient()
  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, status, payment_status")
    .eq("id", orderId)
    .single()

  if (!order || order.user_id !== user.id) return { success: false, error: "Order not found" }
  if (order.status === "cancelled") return { success: false, error: "This order was cancelled" }
  if (!["pending", "failed"].includes(order.payment_status)) {
    return { success: false, error: "This order is already paid" }
  }

  const amount = Number(order.total_amount)
  // The order id is inside the signed transaction id, so a callback can't be
  // pointed at a different order. 36-char uuid + "-" + timestamp.
  const transactionUuid = `${order.id}-${Date.now()}`
  const idempotencyKey = `pay:${provider}:${transactionUuid}`

  const { error: recordError } = await supabase.rpc("record_payment", {
    p_order_id: order.id,
    p_user_id: user.id,
    p_provider: provider,
    p_amount: amount,
    p_idempotency_key: idempotencyKey,
  })
  if (recordError) return { success: false, error: "Could not start the payment. Please try again." }

  if (provider === "esewa") {
    const { payload, endpoint } = buildEsewaPaymentPayload({
      amount,
      transactionUuid,
      // No query string: eSewa appends "?data=..." to this URL as is.
      successUrl: `${SITE_URL}/api/payments/esewa/callback`,
      failureUrl: `${SITE_URL}/orders/${order.id}`,
    })
    return { success: true, esewaForm: { endpoint, fields: payload } }
  }

  const result = await initiateKhalti({
    amount,
    orderId: order.id,
    returnUrl: `${SITE_URL}/api/payments/khalti/verify`,
    websiteUrl: SITE_URL,
  })
  if (!result.success || !result.paymentUrl || !result.pidx) {
    await failPayment(idempotencyKey, result.error || "Khalti initiation failed")
    return { success: false, error: result.error || "Could not start the Khalti payment" }
  }

  // Remember which order this pidx pays for; the callback trusts only this.
  const service = await createServiceClient()
  const { error: saveError } = await service
    .from("payments")
    .update({ provider_reference: result.pidx })
    .eq("idempotency_key", idempotencyKey)
  if (saveError) return { success: false, error: "Could not start the payment. Please try again." }

  return { success: true, redirectUrl: result.paymentUrl }
}
