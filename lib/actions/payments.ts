"use server"

import { requireAuth } from "@/lib/auth"
import { createServerClient } from "@/lib/supabase/server"
import { getEsewaConfig, buildEsewaPaymentPayload } from "@/lib/payments/esewa"
import { getKhaltiConfig, initiateKhalti } from "@/lib/payments/khalti"
import { capturePayment, failPayment } from "@/lib/payments/capture"
import { SITE_URL } from "@/lib/site-config"

const PAYMENT_PROVIDERS = ["cod", "esewa", "khalti"] as const
type PaymentProviderKind = (typeof PAYMENT_PROVIDERS)[number]

export interface AvailableProvider {
  value: PaymentProviderKind
  label: string
  enabled: boolean
}

/** Providers currently available to the marketplace (COD always; online when configured). */
export async function getAvailablePaymentProviders(): Promise<AvailableProvider[]> {
  const esewa = getEsewaConfig()
  const khalti = getKhaltiConfig()

  return [
    { value: "cod", label: "Cash on Delivery", enabled: true },
    { value: "esewa", label: "eSewa", enabled: esewa.enabled },
    { value: "khalti", label: "Khalti", enabled: khalti.enabled },
  ]
}

export interface InitiatePaymentResult {
  success: boolean
  error?: string
  // Gateway redirect target (e.g. eSewa payment form endpoint or Khalti URL).
  redirectUrl?: string
  // For eSewa we POST an HTML form to the gateway; this payload enables that.
  esewaForm?: {
    endpoint: string
    fields: Record<string, string>
  }
}

/**
 * Initiate an online payment for a confirmed order. Verifies ownership and
 * order state server-side, records a pending payment (idempotent
 * via transaction_uuid / idempotency key), then returns the gateway redirect.
 */
export async function initiatePayment(orderId: string, provider: string): Promise<InitiatePaymentResult> {
  let user
  try {
    user = await requireAuth()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  if (!PAYMENT_PROVIDERS.includes(provider as PaymentProviderKind)) {
    return { success: false, error: "Unsupported payment method" }
  }
  if (provider === "cod") return { success: false, error: "COD does not require online payment initiation" }

  const supabase = await createServerClient()

  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, total_amount, status, payment_status")
    .eq("id", orderId)
    .single()

  if (!order) return { success: false, error: "Order not found" }
  if (order.user_id !== user.id) return { success: false, error: "Unauthorized" }
  if (order.payment_status === "paid") return { success: false, error: "Order already paid" }

  const amount = Number(order.total_amount)
  const transactionUuid = `${order.id}-${Date.now()}`.slice(0, 64)
  const idempotencyKey = `pay:${provider}:${order.id}:${transactionUuid}`

  // Record the pending payment attempt (idempotent at the DB level).
  await supabase.rpc("record_payment", {
    p_order_id: orderId,
    p_user_id: user.id,
    p_provider: provider,
    p_amount: amount,
    p_idempotency_key: idempotencyKey,
  })

  if (provider === "esewa") {
    const { payload, endpoint } = buildEsewaPaymentPayload({
      amount,
      transactionUuid,
      productName: "Order payment",
      successUrl: `${SITE_URL}/api/payments/esewa/callback?order_id=${orderId}&uuid=${transactionUuid}`,
      failureUrl: `${SITE_URL}/orders/${orderId}?payment=failed`,
    })
    return {
      success: true,
      esewaForm: { endpoint, fields: Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, String(v)])) },
    }
  }

  if (provider === "khalti") {
    const result = await initiateKhalti({
      amount,
      orderId,
      returnUrl: `${SITE_URL}/api/payments/khalti/verify?order_id=${orderId}&idempotency=${idempotencyKey}`,
      websiteUrl: SITE_URL,
      productName: "Tech Accessories Nepal order",
    })
    if (!result.success || !result.paymentUrl) {
      await failPayment(orderId, "khalti", idempotencyKey, result.error || "Khalti initiation failed")
      return { success: false, error: result.error || "Could not initiate Khalti payment" }
    }
    return { success: true, redirectUrl: result.paymentUrl }
  }

  return { success: false, error: "Payment method unavailable" }
}

/**
 * Server-side confirmation after an eSewa callback. Verifies the callback
 * signature + performs a server-to-server lookup before capturing the payment.
 */
export async function confirmEsewaPayment(params: {
  data: string
  orderId: string
  transactionUuid: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAuth()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const verified = await import("@/lib/payments/esewa").then((m) => m.verifyEsewaCallback(parseQuery(params.data)))
  if (!verified.valid || !verified.transactionUuid) {
    return { success: false, error: "Invalid eSewa callback" }
  }
  if (verified.transactionUuid !== params.transactionUuid) {
    return { success: false, error: "Callback transaction mismatch" }
  }

  const supabase = await createServerClient()
  const { data: order } = await supabase.from("orders").select("id, user_id, total_amount").eq("id", params.orderId).single()
  if (!order) return { success: false, error: "Order not found" }

  const serverSide = await import("@/lib/payments/esewa").then((m) =>
    m.verifyEsewaTransactionServerSide({
      transactionUuid: params.transactionUuid,
      referenceId: verified.referenceId || "",
      totalAmount: String(order.total_amount),
    }),
  )

  if (!serverSide.verified) return { success: false, error: serverSide.message || "eSewa verification failed" }

  const idempotencyKey = `pay:esewa:${params.orderId}:${params.transactionUuid}`
  const result = await capturePayment({
    orderId: params.orderId,
    provider: "esewa",
    providerReference: verified.referenceId || params.transactionUuid,
    amount: Number(order.total_amount),
    idempotencyKey,
    providerPayload: { transaction_uuid: params.transactionUuid },
  })

  return result.success ? { success: true } : { success: false, error: result.error }
}

/**
 * Server-side confirmation after a Khalti redirect. Verifies via the Khalti
 * lookup API before capturing the payment.
 */
export async function confirmKhaltiPayment(params: {
  pidx: string
  orderId: string
  idempotency: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAuth()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const khalti = await import("@/lib/payments/khalti").then((m) => m.verifyKhalti(params.pidx))
  if (!khalti.success) return { success: false, error: khalti.error || "Khalti verification failed" }

  const supabase = await createServerClient()
  const { data: order } = await supabase.from("orders").select("id, user_id, total_amount").eq("id", params.orderId).single()
  if (!order) return { success: false, error: "Order not found" }

  const result = await capturePayment({
    orderId: params.orderId,
    provider: "khalti",
    providerReference: khalti.transactionId || params.pidx,
    amount: Number(order.total_amount),
    idempotencyKey: params.idempotency || `pay:khalti:${params.orderId}:${params.pidx}`,
    providerPayload: { pidx: params.pidx },
  })

  return result.success ? { success: true } : { success: false, error: result.error }
}

function parseQuery(data: string): Record<string, string | undefined> {
  try {
    return JSON.parse(decodeURIComponent(data)) as Record<string, string>
  } catch {
    return {}
  }
}
