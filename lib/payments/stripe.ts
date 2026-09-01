// Stripe payment integration (optional). Activates only when a Stripe secret
// key is configured. Uses a PaymentIntent + webhook for authoritative
// confirmation.

import { createHmac, timingSafeEqual } from "crypto"

export function getStripeConfig() {
  const secretKey = process.env.STRIPE_SECRET_KEY
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  const enabled = Boolean(secretKey)

  return { enabled, secretKey: secretKey || "", webhookSecret: webhookSecret || "" }
}

export type StripeMode = "checkout" | "payment_intent"

/**
 * Verify a Stripe webhook signature (Stripe-Signature header using HMAC-SHA256).
 * Returns the parsed payload, or null if the signature is invalid.
 */
export async function verifyStripeWebhook(
  rawBody: string | Buffer,
  signatureHeader: string | null,
): Promise<Record<string, unknown> | null> {
  const { webhookSecret, enabled } = getStripeConfig()
  if (!enabled || !webhookSecret || !signatureHeader) return null

  const [t, v1] = parseStripeSignature(signatureHeader)
  if (!t || !v1) return null

  const expected = createHmac("sha256", webhookSecret)
    .update(`${t}.${typeof rawBody === "string" ? rawBody : rawBody.toString("utf8")}`)
    .digest("hex")

  const provided = Buffer.from(v1, "hex")
  const expectedBuf = Buffer.from(expected, "hex")
  if (provided.length !== expectedBuf.length || !timingSafeEqual(provided, expectedBuf)) return null

  try {
    return JSON.parse(typeof rawBody === "string" ? rawBody : rawBody.toString("utf8"))
  } catch {
    return null
  }
}

function parseStripeSignature(header: string): [string | null, string | null] {
  let timestamp: string | null = null
  let v1: string | null = null
  for (const part of header.split(",")) {
    const [k, ...v] = part.trim().split("=")
    if (k === "t") timestamp = v.join("=")
    if (k === "v1") v1 = v.join("=")
  }
  return [timestamp, v1]
}
