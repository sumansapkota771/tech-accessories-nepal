import { createHmac } from "crypto"

// eSewa Merchant Payment integration.
// https://developer.esewa.com.np
//
// Flow:
//  1. Server builds a signed payment form / payload (total_amount,
//     transaction_uuid, product_code) and redirects the buyer to eSewa.
//  2. eSewa redirects the buyer back to success_url/failure_url after
//     processing. The callback is trusted only after server-side verification
//     against the eSewa transaction-status API (which is signed with a secret
//     key that only the merchant and eSewa know).
//  3. The verification response drives the idempotent capture.

const ESEWA_API_PAYMENT = "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
const ESEWA_API_PAYMENT_LIVE = "https://epay.esewa.com.np/api/epay/main/v2/form"
const ESEWA_API_STATUS = "https://rc-epay.esewa.com.np/api/epay/transaction/status/"
const ESEWA_API_STATUS_LIVE = "https://epay.esewa.com.np/api/epay/transaction/status/"

export function getEsewaConfig() {
  const productCode = process.env.ESEWA_MERCHANT_CODE
  const secretKey = process.env.ESEWA_SECRET_KEY
  const live = process.env.ESEWA_LIVE === "true"
  const enabled = Boolean(productCode && secretKey)

  return {
    enabled,
    productCode: productCode || "",
    secretKey: secretKey || "",
    paymentEndpoint: live ? ESEWA_API_PAYMENT_LIVE : ESEWA_API_PAYMENT,
    statusEndpoint: live ? ESEWA_API_STATUS_LIVE : ESEWA_API_STATUS,
    live,
  }
}

function hmacSha256(key: string, data: string): string {
  return createHmac("sha256", key).update(data).digest("base64")
}

/**
 * Build the signed payload posted to eSewa. The signature is a base64 HMAC-SHA256
 * over `total_amount,transaction_uuid,product_code` using the merchant secret.
 */
export function buildEsewaPaymentPayload(opts: {
  amount: number
  transactionUuid: string
  productName: string
  successUrl: string
  failureUrl: string
}) {
  const { productCode, secretKey, paymentEndpoint } = getEsewaConfig()
  if (!productCode || !secretKey) {
    throw new Error("eSewa is not configured")
  }

  const amountStr = amountFormatter(opts.amount)
  const signatureData = `${amountStr},${opts.transactionUuid},${productCode}`
  const signature = hmacSha256(secretKey, signatureData)

  const payload = {
    amount: amountStr,
    tax_amount: "0",
    total_amount: amountStr,
    transaction_uuid: opts.transactionUuid,
    product_code: productCode,
    product_service_charge: "0",
    product_delivery_charge: "0",
    success_url: opts.successUrl,
    failure_url: opts.failureUrl,
    signed_field_names: "total_amount,transaction_uuid,product_code",
    signature,
    product_name: opts.productName,
  }

  return { payload, endpoint: paymentEndpoint }
}

function amountFormatter(amount: number): string {
  return Math.round(amount).toString()
}

/**
 * Verify the callback query parameters returned by eSewa after a payment
 * attempt. Confirms the signature using the merchant secret. Returns the
 * expected transaction_uuid on success or null on tampering.
 */
export function verifyEsewaCallback(params: Record<string, string | undefined>): {
  valid: boolean
  transactionUuid?: string
  referenceId?: string
} {
  const { secretKey } = getEsewaConfig()
  if (!secretKey) return { valid: false }

  const data = params.data
  if (!data) return { valid: false }

  try {
    const decoded = JSON.parse(decodeURIComponent(data)) as Record<string, string>

    const transactionCode = decoded.transaction_code ?? ""
    const status = decoded.status ?? ""
    const totalAmount = decoded.total_amount ?? ""
    const transactionUuid = decoded.transaction_uuid ?? ""
    const productCode = decoded.product_code ?? ""
    const refId = decoded.ref_id ?? ""

    const computed = hmacSha256(
      secretKey,
      `${transactionCode},${status},${totalAmount},${transactionUuid},${productCode},${decoded.product_name ?? ""}`,
    )

    if (decoded.signature !== computed) return { valid: false }
    if (status !== "COMPLETE" && status !== "FULL_PAYMENT" && status !== "SUCCESS") {
      return { valid: false }
    }

    return { valid: true, transactionUuid, referenceId: refId }
  } catch {
    return { valid: false }
  }
}

/**
 * Server-side transaction lookup. eSewa's status endpoint requires a signature
 * over `transaction_code,status_code,total_amount,transaction_uuid,product_code,product_name`.
 * We re-verify the transaction server-to-server to prevent forged callbacks.
 */
export async function verifyEsewaTransactionServerSide(opts: {
  transactionUuid: string
  referenceId: string
  totalAmount: string
}): Promise<{ verified: boolean; status?: string; message?: string }> {
  const { productCode, secretKey, statusEndpoint, enabled } = getEsewaConfig()
  if (!enabled) return { verified: false, message: "eSewa not configured" }

  const signature = hmacSha256(
    secretKey,
    `${opts.referenceId},COMPLETE,${amountFormatter(Number(opts.totalAmount))},${opts.transactionUuid},${productCode},N/A`,
  )

  const formBody = new URLSearchParams({
    product_code: productCode,
    transaction_uuid: opts.transactionUuid,
    total_amount: amountFormatter(Number(opts.totalAmount)),
    transaction_code: opts.referenceId,
    status_code: "COMPLETE",
    signature,
  })

  try {
    const res = await fetch(`${statusEndpoint}${opts.transactionUuid}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formBody.toString(),
      cache: "no-store",
    })

    const data = (await res.json()) as { status?: string; message?: string; signature?: string; [k: string]: unknown }
    if (!res.ok && !data.status) {
      return { verified: false, message: data.message || "eSewa status lookup failed" }
    }
    const isComplete = data.status === "COMPLETE" || data.status === "FULL_PAYMENT"
    return { verified: isComplete, status: data.status, message: data.message }
  } catch {
    return { verified: false, message: "eSewa status lookup request failed" }
  }
}
