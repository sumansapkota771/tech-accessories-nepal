import { createHmac, timingSafeEqual } from "crypto"

// eSewa ePay v2.  https://developer.esewa.com.np/pages/Epay
//
// 1. We POST a signed form to eSewa. The signed message is "key=value" pairs
//    joined by commas, in the order listed in signed_field_names.
// 2. eSewa redirects to success_url with ?data=<base64 JSON>, signed the same way.
// 3. We confirm with the status API before capturing anything.

const FORM_URL_TEST = "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
const FORM_URL_LIVE = "https://epay.esewa.com.np/api/epay/main/v2/form"
const STATUS_URL_TEST = "https://rc.esewa.com.np/api/epay/transaction/status/"
const STATUS_URL_LIVE = "https://epay.esewa.com.np/api/epay/transaction/status/"

export function getEsewaConfig() {
  const productCode = process.env.ESEWA_MERCHANT_CODE
  const secretKey = process.env.ESEWA_SECRET_KEY
  const live = process.env.ESEWA_LIVE === "true"

  return {
    enabled: Boolean(productCode && secretKey),
    productCode: productCode || "",
    secretKey: secretKey || "",
    paymentEndpoint: live ? FORM_URL_LIVE : FORM_URL_TEST,
    statusEndpoint: process.env.ESEWA_STATUS_URL || (live ? STATUS_URL_LIVE : STATUS_URL_TEST),
    live,
  }
}

function sign(fields: Record<string, unknown>, names: string[], secretKey: string): string {
  const message = names.map((name) => `${name}=${fields[name]}`).join(",")
  return createHmac("sha256", secretKey).update(message).digest("base64")
}

const formatAmount = (amount: number) => String(Math.round(amount * 100) / 100)

// eSewa may send amounts back with thousands separators ("1,000.0").
const parseAmount = (value: unknown) => Number(String(value ?? "").replace(/,/g, ""))

export function buildEsewaPaymentPayload(opts: {
  amount: number
  transactionUuid: string
  successUrl: string
  failureUrl: string
}) {
  const { productCode, secretKey, paymentEndpoint, enabled } = getEsewaConfig()
  if (!enabled) throw new Error("eSewa is not configured")

  const fields = {
    amount: formatAmount(opts.amount),
    tax_amount: "0",
    total_amount: formatAmount(opts.amount),
    transaction_uuid: opts.transactionUuid,
    product_code: productCode,
    product_service_charge: "0",
    product_delivery_charge: "0",
    success_url: opts.successUrl,
    failure_url: opts.failureUrl,
    signed_field_names: "total_amount,transaction_uuid,product_code",
  }
  const signature = sign(fields, fields.signed_field_names.split(","), secretKey)

  return { payload: { ...fields, signature }, endpoint: paymentEndpoint }
}

/** Decode and authenticate the `data` parameter eSewa redirects back with. */
export function decodeEsewaCallback(
  data: string,
): { transactionUuid: string; transactionCode: string } | null {
  const { secretKey, productCode, enabled } = getEsewaConfig()
  if (!enabled) return null

  try {
    const decoded = JSON.parse(Buffer.from(data, "base64").toString("utf8")) as Record<string, unknown>
    const names = String(decoded.signed_field_names ?? "").split(",")
    // The fields we act on must be covered by the signature.
    if (!["status", "total_amount", "transaction_uuid", "product_code"].every((n) => names.includes(n))) {
      return null
    }
    const expected = Buffer.from(sign(decoded, names, secretKey))
    const provided = Buffer.from(String(decoded.signature ?? ""))
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null
    if (decoded.status !== "COMPLETE" || decoded.product_code !== productCode) return null

    return {
      transactionUuid: String(decoded.transaction_uuid),
      transactionCode: String(decoded.transaction_code ?? ""),
    }
  } catch {
    return null
  }
}

/** Server-to-server lookup. `amount` is what eSewa says was paid. */
export async function checkEsewaTransaction(opts: {
  transactionUuid: string
  totalAmount: number
}): Promise<{ verified: boolean; amount: number; referenceId?: string }> {
  const { productCode, statusEndpoint, enabled } = getEsewaConfig()
  if (!enabled) return { verified: false, amount: 0 }

  const query = new URLSearchParams({
    product_code: productCode,
    total_amount: formatAmount(opts.totalAmount),
    transaction_uuid: opts.transactionUuid,
  })

  try {
    const res = await fetch(`${statusEndpoint}?${query}`, { cache: "no-store" })
    const data = (await res.json()) as { status?: string; total_amount?: unknown; ref_id?: string }
    return {
      verified: res.ok && data.status === "COMPLETE",
      amount: parseAmount(data.total_amount),
      referenceId: data.ref_id,
    }
  } catch {
    return { verified: false, amount: 0 }
  }
}
