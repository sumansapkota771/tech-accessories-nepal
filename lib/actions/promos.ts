"use server"

import { z } from "zod"
import { requireAdmin } from "@/lib/auth"
import { createServerClient } from "@/lib/supabase/server"
import { createAuditLog } from "@/lib/audit"

const promoSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,30}$/, "Use 3-30 letters, numbers, - or _"),
    discount_type: z.enum(["percentage", "fixed"]),
    discount_value: z.number().positive("Enter a discount greater than zero"),
    min_order_amount: z.number().nonnegative().nullable(),
    max_uses: z.number().int().positive().nullable(),
    vendor_id: z.string().uuid().nullable(),
    expires_at: z.string().datetime().nullable(),
  })
  .refine((p) => p.discount_type !== "percentage" || p.discount_value <= 50, {
    message: "Percentage discounts are limited to 50%",
  })

export type PromoInput = z.input<typeof promoSchema>

export async function createPromoCode(input: PromoInput): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Admin access required" }
  }
  const parsed = promoSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.errors[0]?.message }

  const supabase = await createServerClient()
  const { data, error } = await supabase.from("promo_codes").insert(parsed.data).select("id").single()
  if (error) {
    return { success: false, error: error.code === "23505" ? "That code already exists" : "Could not create the code" }
  }
  await createAuditLog({ action: "promo.created", entityType: "promo_code", entityId: data.id, newValue: parsed.data })
  return { success: true }
}

export async function setPromoActive(id: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Admin access required" }
  }
  const supabase = await createServerClient()
  const { error } = await supabase.from("promo_codes").update({ is_active: isActive }).eq("id", id)
  if (error) return { success: false, error: "Could not update the code" }
  await createAuditLog({ action: "promo.updated", entityType: "promo_code", entityId: id, newValue: { is_active: isActive } })
  return { success: true }
}
