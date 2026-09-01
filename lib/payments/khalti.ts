// Khalti ePayment integration.
// https://docs.khalti.com
//
// Flow:
//  1. Server initiates a payment via the Khalti API, receiving a pidx and
//     payment_url to which the buyer is redirected.
//  2. Buyer is redirected back with a pidx in the query string.
//  3. Server verifies the payment via the Khalti lookup API (server-to-server)
//     before marking the order paid. The client is never trusted.

export function getKhaltiConfig() {
  const secretKey = process.env.KHALTI_SECRET_KEY
  const enabled = Boolean(secretKey)

  return {
    enabled,
    secretKey: secretKey || "",
  }
}

const KHALTI_INITIATE_URL = "https://a.khalti.com/api/v2/epayment/initiate/"
const KHALTI_LOOKUP_URL = "https://a.khalti.com/api/v2/epayment/lookup/"

export interface KhaltiInitiateResult {
  success: boolean
  pidx?: string
  paymentUrl?: string
  error?: string
}

/**
 * Server-side payment initiation.
 */
export async function initiateKhalti(opts: {
  amount: number // in NPR (will be converted to paisa by the API)
  orderId: string
  notes?: string
  returnUrl: string
  websiteUrl: string
  productName?: string
}): Promise<KhaltiInitiateResult> {
  const { secretKey, enabled } = getKhaltiConfig()
  if (!enabled) return { success: false, error: "Khalti is not configured" }

  // Khalti expects amounts in paisa.
  const amountPaisa = Math.round(opts.amount * 100)

  try {
    const res = await fetch(KHALTI_INITIATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${secretKey}`,
      },
      body: JSON.stringify({
        return_url: opts.returnUrl,
        website_url: opts.websiteUrl,
        amount: amountPaisa,
        purchase_order_id: opts.orderId,
        purchase_order_name: opts.productName || "Tech Accessories Nepal order",
        customer_info: { name: "", email: "", phone: "" },
      }),
      cache: "no-store",
    })

    const data = (await res.json()) as { pidx?: string; payment_url?: string; error_key?: string; detail?: string }
    if (!res.ok || !data.pidx) {
      return { success: false, error: data.detail || data.error_key || "Khalti initiation failed" }
    }
    return { success: true, pidx: data.pidx, paymentUrl: data.payment_url }
  } catch {
    return { success: false, error: "Khalti initiation request failed" }
  }
}

export interface KhaltiVerifyResult {
  success: boolean
  status?: string
  transactionId?: string
  error?: string
}

/**
 * Server-to-server verification of a payment using its pidx. This is the
 * authoritative confirmation — never trust the redirect query string alone.
 */
export async function verifyKhalti(pidx: string): Promise<KhaltiVerifyResult> {
  const { secretKey, enabled } = getKhaltiConfig()
  if (!enabled) return { success: false, error: "Khalti is not configured" }

  try {
    const res = await fetch(KHALTI_LOOKUP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${secretKey}`,
      },
      body: JSON.stringify({ pidx }),
      cache: "no-store",
    })

    const data = (await res.json()) as {
      status?: string
      transaction_id?: string
      total_amount?: number
      ref_id?: string
      error_key?: string
      [k: string]: unknown
    }

    if (!res.ok) return { success: false, error: data.error_key || "Khalti verification failed" }

    const isComplete = data.status === "Completed" || data.status === "Paid"
    return {
      success: isComplete,
      status: data.status,
      transactionId: data.transaction_id || data.ref_id || pidx,
    }
  } catch {
    return { success: false, error: "Khalti verification request failed" }
  }
}
