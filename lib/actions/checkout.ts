"use server"

import { createServerClient } from "@/lib/supabase/server"
import { placeOrderSchema } from "@/lib/validation"
import { rpcMessage } from "@/lib/rpc-error"
import { sendEmail, emailUser } from "@/lib/email"
import { formatNPR } from "@/lib/currency"
import type { DeliveryMethod, Quote } from "@/lib/types"

/** What the signed-in buyer's cart costs, priced by the database. */
export async function getCartQuote(
  deliveryMethod: DeliveryMethod = "standard",
  promoCode?: string | null,
): Promise<{ quote?: Quote; error?: string }> {
  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("quote_order", {
    p_delivery_method: deliveryMethod,
    p_promo_code: promoCode?.trim().slice(0, 40) || null,
  })
  if (error) return { error: rpcMessage(error, "Could not calculate your total.") }
  return { quote: data as Quote }
}

export async function placeOrder(
  shippingAddress: {
    fullName: string
    phone: string
    address: string
    city: string
    postalCode: string
    notes: string
  },
  paymentMethod: string,
  deliveryMethod: string = "standard",
  orderNotes: string = "",
  acceptTerms: boolean = false,
  promoCode: string | null = null,
): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const parsed = placeOrderSchema.safeParse({
    shippingAddress,
    paymentMethod,
    deliveryMethod,
    notes: orderNotes,
    termsAccepted: acceptTerms,
  })
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid input" }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "You must be signed in to place an order." }

  // Prices, stock, seller split and totals are all decided inside the database.
  const { data, error } = await supabase.rpc("place_order", {
    p_shipping: {
      full_name: shippingAddress.fullName,
      phone: shippingAddress.phone,
      address: shippingAddress.address,
      city: shippingAddress.city,
      postal_code: shippingAddress.postalCode,
      notes: shippingAddress.notes,
    },
    p_payment_method: paymentMethod,
    p_delivery_method: deliveryMethod,
    p_notes: orderNotes || null,
    p_promo_code: promoCode?.trim().slice(0, 40) || null,
  })
  if (error) return { success: false, error: rpcMessage(error, "Failed to place your order. Please try again.") }

  const { order_id: orderId, total } = data as { order_id: string; total: number }

  await sendEmail(user.email, {
    subject: "We have your order",
    message: `Thank you. Your order for ${formatNPR(total)} has been received.`,
    path: `/orders/${orderId}`,
  })
  const { data: sellers } = await supabase.from("suborders").select("vendors(user_id)").eq("order_id", orderId)
  await Promise.all(
    (sellers ?? []).map((row) =>
      emailUser((row.vendors as unknown as { user_id: string } | null)?.user_id, {
        subject: "New order received",
        message: "You have a new order. Please review and accept it.",
        path: "/vendor",
      }),
    ),
  )

  return { success: true, orderId }
}
