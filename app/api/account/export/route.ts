import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

/** Download everything we hold about the signed-in user, as JSON. */
export async function GET() {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return new NextResponse("Sign in required", { status: 401 })

  const id = user.id
  const [profile, addresses, orders, returns, reviews, wishlist, cart, notifications, messages] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id),
    supabase.from("addresses").select("*").eq("user_id", id),
    supabase.from("orders").select("*, order_items(*, products(name))").eq("user_id", id),
    supabase.from("return_requests").select("*").eq("user_id", id),
    supabase.from("reviews").select("*").eq("user_id", id),
    supabase.from("wishlists").select("*, products(name)").eq("user_id", id),
    supabase.from("cart_items").select("*, products(name)").eq("user_id", id),
    supabase.from("notifications").select("*").eq("user_id", id),
    supabase.from("order_messages").select("*").eq("sender_id", id),
  ])

  const body = {
    exported_at: new Date().toISOString(),
    account: { id, email: user.email, created_at: user.created_at },
    profile: profile.data,
    addresses: addresses.data,
    orders: orders.data,
    returns: returns.data,
    reviews: reviews.data,
    wishlist: wishlist.data,
    cart: cart.data,
    notifications: notifications.data,
    messages_sent: messages.data,
  }

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="my-data.json"',
      "Cache-Control": "no-store",
    },
  })
}
