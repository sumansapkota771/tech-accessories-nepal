import type { SupabaseClient } from "@supabase/supabase-js"

export interface CartAddition {
  productId: string
  quantity?: number
  variants?: Record<string, string> | null
}

const variantKey = (variants: Record<string, string> | null | undefined) =>
  JSON.stringify(Object.entries(variants ?? {}).sort(([a], [b]) => a.localeCompare(b)))

const lineKey = (productId: string, variants: Record<string, string> | null | undefined) =>
  `${productId}:${variantKey(variants)}`

/**
 * Add products to a cart. A product can have one line per variant choice, so
 * lines are matched on product + variants (there is no single unique key to
 * upsert on).
 *
 * mode "increment" adds to what is there; "ensure" makes sure the cart holds at
 * least that many, so repeating a reorder or a build doesn't double it.
 */
export async function addItemsToCart(
  supabase: SupabaseClient,
  userId: string,
  additions: CartAddition[],
  mode: "increment" | "ensure" = "increment",
): Promise<{ error: string | null }> {
  const wanted = new Map<string, Required<CartAddition>>()
  for (const { productId, quantity = 1, variants = null } of additions) {
    const key = lineKey(productId, variants)
    const previous = wanted.get(key)?.quantity ?? 0
    wanted.set(key, { productId, variants, quantity: previous + quantity })
  }
  if (wanted.size === 0) return { error: null }

  const { data: existing, error: readError } = await supabase
    .from("cart_items")
    .select("id, product_id, quantity, variant_selections")
    .eq("user_id", userId)
    .in("product_id", [...new Set([...wanted.values()].map((item) => item.productId))])
  if (readError) return { error: readError.message }

  const lines = new Map((existing ?? []).map((row) => [lineKey(row.product_id, row.variant_selections), row]))

  for (const [key, item] of wanted) {
    const line = lines.get(key)
    const quantity = Math.min(
      999,
      line ? (mode === "increment" ? line.quantity + item.quantity : Math.max(line.quantity, item.quantity)) : item.quantity,
    )
    const { error } = line
      ? await supabase.from("cart_items").update({ quantity }).eq("id", line.id)
      : await supabase.from("cart_items").insert({
          user_id: userId,
          product_id: item.productId,
          quantity,
          variant_selections: item.variants,
        })
    if (error) return { error: error.message }
  }

  return { error: null }
}
