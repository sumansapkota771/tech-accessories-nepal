import { Button } from "@/components/ui/button"
import { Package, Heart, User, ShoppingBag, ArrowRight } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import type { User as SupabaseUser } from "@supabase/supabase-js"

interface AccountOverviewProps {
  user: SupabaseUser
}

export async function AccountOverview({ user }: AccountOverviewProps) {
  const supabase = await createClient()

  // Get user stats
  const [ordersResult, cartResult, wishlistResult] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact" }).eq("user_id", user.id),
    supabase.from("cart_items").select("quantity").eq("user_id", user.id),
    supabase.from("wishlists").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ])

  const totalOrders = ordersResult.count || 0
  const cartItems = cartResult.data?.reduce((sum, item) => sum + item.quantity, 0) || 0
  const wishlistCount = wishlistResult.count || 0

  const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Member"

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-4 sm:p-6 rounded-sm border border-[var(--rule)] bg-[var(--paper-raised)] flex items-center gap-4 sm:gap-5">
        <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-sm bg-[var(--signal-wash)] border border-[var(--rule)] flex items-center justify-center shrink-0">
          <User className="h-6 w-6 sm:h-7 sm:w-7 text-[var(--signal)]" strokeWidth={1.5} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-[-0.02em] break-words">
            Welcome back, {displayName}
          </h2>
          <p className="t-meta text-[var(--ink-3)] mt-0.5 truncate">{user.email}</p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Orders",
            value: totalOrders,
            icon: Package,
            href: "/account/orders",
            desc: "All time",
          },
          {
            label: "Cart Items",
            value: cartItems,
            icon: ShoppingBag,
            href: "/cart",
            desc: "Currently saved",
          },
          {
            label: "Wishlist",
            value: wishlistCount,
            icon: Heart,
            href: "/account/wishlist",
            desc: "Saved products",
          },
        ].map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group flex items-center gap-4 p-4 sm:p-5 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] hover:border-[var(--rule-strong)] hover:bg-[var(--paper-raised)] transition-all"
          >
            <div className="flex items-center justify-center h-11 w-11 shrink-0 rounded-sm bg-[var(--paper-raised)] border border-[var(--rule)]">
              <stat.icon
                className="h-5 w-5 text-[var(--ink-3)] group-hover:text-[var(--signal)] transition-colors"
                strokeWidth={1.5}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)] tabular-nums leading-none">{stat.value}</p>
              <p className="t-label font-semibold text-[var(--ink)] mt-1.5">{stat.label}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-[var(--rule-strong)] group-hover:text-[var(--ink-2)] shrink-0 transition-all group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="t-label font-bold text-[var(--ink)] uppercase tracking-wider mb-4 pb-3 border-b border-[var(--rule)]">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { href: "/account/orders", label: "View Order History", icon: Package },
            { href: "/account/profile", label: "Edit Profile", icon: User },
            { href: "/account/wishlist", label: "View Wishlist", icon: Heart },
            { href: "/products", label: "Continue Shopping", icon: ShoppingBag },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 p-4 rounded-sm border border-[var(--rule)] hover:border-[var(--ink)] transition-all bg-[var(--paper-sunk)]"
            >
              <action.icon
                className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal)] transition-colors shrink-0"
                strokeWidth={1.5}
              />
              <span className="t-label text-[var(--ink-2)] group-hover:text-[var(--ink)] transition-colors">{action.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--rule-strong)] group-hover:text-[var(--ink-2)] ml-auto transition-all group-hover:translate-x-0.5" strokeWidth={1.5} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
