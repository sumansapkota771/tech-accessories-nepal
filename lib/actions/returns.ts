"use server"

import { requireAdmin } from "@/lib/auth"
import { createServerClient } from "@/lib/supabase/server"
import { rpcMessage } from "@/lib/rpc-error"
import { emailUser } from "@/lib/email"

interface ActionResult {
  success: boolean
  error?: string
}

/** Buyer asks to return one seller's delivered items (7-day window). */
export async function requestReturn(suborderId: string, reason: string, details?: string): Promise<ActionResult> {
  const supabase = await createServerClient()
  const { error } = await supabase.rpc("request_return", {
    p_suborder_id: suborderId,
    p_reason: reason,
    p_details: details?.trim() || null,
  })
  if (error) return { success: false, error: rpcMessage(error, "Could not send your return request") }
  return { success: true }
}

/**
 * Admin decision. "refund" records money already sent back by hand, so it needs
 * that transfer's reference.
 */
export async function reviewReturn(
  requestId: string,
  action: "approve" | "reject" | "refund",
  options: { notes?: string; reference?: string; restock?: boolean } = {},
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Admin access required" }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("review_return", {
    p_request_id: requestId,
    p_action: action,
    p_notes: options.notes?.trim() || null,
    p_reference: options.reference?.trim() || null,
    p_restock: options.restock ?? false,
  })
  if (error) return { success: false, error: rpcMessage(error, "Could not update the request") }

  const change = data as { order_id: string; buyer_id: string | null; status: string }
  await emailUser(change.buyer_id, {
    subject: `Return ${change.status}`,
    message: `There is an update on your return: it is now ${change.status}.`,
    path: `/orders/${change.order_id}`,
  })
  return { success: true }
}
