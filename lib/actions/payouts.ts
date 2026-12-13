"use server"

import { requireAuth, requireAdmin } from "@/lib/auth"
import { createAuditLog } from "@/lib/audit"
import { createServerClient } from "@/lib/supabase/server"
import { payoutRequestSchema } from "@/lib/validation"
import { rpcMessage } from "@/lib/rpc-error"

interface ActionResult {
  success: boolean
  error?: string
  payoutId?: string
}

export async function requestPayout(amount: number, paymentMethod: string, notes?: string): Promise<ActionResult> {
  try {
    await requireAuth()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const parsed = payoutRequestSchema.safeParse({ amount, payment_method: paymentMethod, notes })
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid input" }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("request_payout", {
    p_amount: amount,
    p_method: paymentMethod,
    p_notes: notes || null,
  })
  if (error) return { success: false, error: rpcMessage(error, "Failed to create payout request") }

  return { success: true, payoutId: data as string }
}

export async function reviewPayout(
  payoutId: string,
  status: "approved" | "completed" | "failed" | "cancelled",
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  // Checks the transition, debits the wallet on completion and tells the seller.
  const { error } = await supabase.rpc("process_payout", { p_payout_id: payoutId, p_status: status })
  if (error) return { success: false, error: rpcMessage(error, "Failed to update payout") }

  await createAuditLog({
    action: status === "completed" || status === "approved" ? "payout.approved" : "payout.rejected",
    entityType: "payout",
    entityId: payoutId,
    newValue: { status },
  })
  return { success: true }
}
