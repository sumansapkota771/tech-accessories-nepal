"use server"

import { createServerClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth"
import { addItemsToCart } from "@/lib/cart"
import { rpcMessage } from "@/lib/rpc-error"
import { emailUser } from "@/lib/email"
import type { OrderStatus, SuborderStatus } from "@/lib/types"

// Status changes, stock, wallet entries, timeline events and notifications are
// applied together by database functions, which also check who is asking.

interface ActionResult {
  success: boolean
  error?: string
}

interface StatusChange {
  order_id: string
  buyer_id: string | null
  status: string
}

async function emailStatus(change: StatusChange) {
  await emailUser(change.buyer_id, {
    subject: "Your order has been updated",
    message: `Your order is now: ${change.status.replace(/_/g, " ")}.`,
    path: `/orders/${change.order_id}`,
  })
}

// Seller (own part of the order) or admin.
export async function advanceSuborderStatus(
  suborderId: string,
  newStatus: SuborderStatus,
  notes?: string,
  trackingNumber?: string,
): Promise<ActionResult> {
  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("advance_suborder_status", {
    p_suborder_id: suborderId,
    p_new_status: newStatus,
    p_notes: notes || null,
    p_tracking: trackingNumber || null,
  })
  if (error) return { success: false, error: rpcMessage(error, "Failed to update order status") }

  await emailStatus(data as StatusChange)
  return { success: true }
}

// Admin only.
export async function advanceMasterOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  notes?: string,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Admin access required" }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("admin_set_order_status", {
    p_order_id: orderId,
    p_status: newStatus,
    p_notes: notes || null,
  })
  if (error) return { success: false, error: rpcMessage(error, "Failed to update order status") }

  await emailStatus(data as StatusChange)
  return { success: true }
}

// Timeline events. Row-level security limits these to the buyer, the sellers on
// the order, and admins.
export async function getOrderTimeline(orderId: string) {
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("order_events")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true })

  if (error) {
    console.error("Error fetching timeline:", error)
    return []
  }
  return data || []
}

// Buyer cancels before the seller starts preparing.
export async function cancelOrder(orderId: string, reason?: string): Promise<ActionResult> {
  const supabase = await createServerClient()
  const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId, p_reason: reason || null })
  if (error) return { success: false, error: rpcMessage(error, "Failed to cancel order") }
  return { success: true }
}

// Put a previous order's items back in the cart (owner only).
export async function reorderOrder(orderId: string): Promise<ActionResult> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "Authentication required" }

  const { data: order } = await supabase.from("orders").select("user_id").eq("id", orderId).single()
  if (!order || order.user_id !== user.id) return { success: false, error: "Not authorized" }

  const { data: items, error } = await supabase
    .from("order_items")
    .select("product_id, quantity, variant_selections, products!inner(is_active)")
    .eq("order_id", orderId)
    .eq("products.is_active", true)
  if (error || !items?.length) {
    return { success: false, error: "None of these items are available any more" }
  }

  const added = await addItemsToCart(
    supabase,
    user.id,
    items.map((item) => ({
      productId: item.product_id,
      quantity: item.quantity,
      variants: item.variant_selections,
    })),
    "ensure",
  )
  return added.error ? { success: false, error: "Failed to add items to cart" } : { success: true }
}
