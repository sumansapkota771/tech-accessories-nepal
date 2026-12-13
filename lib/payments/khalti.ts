// Khalti ePayment.  https://docs.khalti.com/khalti-epayment/
//
// 1. We initiate server-side, get a pidx + payment_url, and redirect the buyer.
// 2. Khalti redirects back with the pidx.
// 3. We confirm with the lookup API. Only "Completed" means paid.

export function getKhaltiConfig() {
  const secretKey = process.env.KHALTI_SECRET_KEY
  const live = process.env.KHALTI_LIVE === "true"

  return {
    enabled: Boolean(secretKey),
    secretKey: secretKey || "",
    baseUrl: live ? "https://khalti.com/api/v2" : "https://dev.khalti.com/api/v2",
    live,
  }
}

async function call<T>(path: string, body: unknown): Promise<{ ok: boolean; data: T }> {
  const { baseUrl, secretKey } = getKhaltiConfig()
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${secretKey}` },
    body: JSON.stringify(body),
    cache: "no-store",
  })
  return { ok: res.ok, data: (await res.json()) as T }
}

export async function initiateKhalti(opts: {
  amount: number // NPR
  orderId: string
  returnUrl: string
  websiteUrl: string
}): Promise<{ success: boolean; pidx?: string; paymentUrl?: string; error?: string }> {
  if (!getKhaltiConfig().enabled) return { success: false, error: "Khalti is not configured" }

  try {
    const { ok, data } = await call<{ pidx?: string; payment_url?: string; detail?: string; error_key?: string }>(
      "/epayment/initiate/",
      {
        return_url: opts.returnUrl,
        website_url: opts.websiteUrl,
        amount: Math.round(opts.amount * 100), // paisa
        purchase_order_id: opts.orderId,
        purchase_order_name: "Tech Accessories Nepal order",
      },
    )
    if (!ok || !data.pidx || !data.payment_url) {
      return { success: false, error: data.detail || data.error_key || "Khalti initiation failed" }
    }
    return { success: true, pidx: data.pidx, paymentUrl: data.payment_url }
  } catch {
    return { success: false, error: "Khalti initiation request failed" }
  }
}

/** `amount` (NPR) is what Khalti says was paid. */
export async function verifyKhalti(
  pidx: string,
): Promise<{ success: boolean; amount: number; transactionId?: string; error?: string }> {
  if (!getKhaltiConfig().enabled) return { success: false, amount: 0, error: "Khalti is not configured" }

  try {
    const { ok, data } = await call<{ status?: string; total_amount?: number; transaction_id?: string | null }>(
      "/epayment/lookup/",
      { pidx },
    )
    return {
      success: ok && data.status === "Completed",
      amount: Number(data.total_amount ?? 0) / 100,
      transactionId: data.transaction_id ?? undefined,
    }
  } catch {
    return { success: false, amount: 0, error: "Khalti verification request failed" }
  }
}
