"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Home, LayoutGrid, ShoppingBag, User, Heart } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { CART_CHANGED, onEvent, openCartPanel } from "@/lib/cart-events"
import { cn } from "@/lib/utils"

interface BottomNavProps {
  className?: string
}

export function MobileBottomNav({ className }: BottomNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [cartCount, setCartCount] = useState(0)
  const [user, setUser] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    let active = true

    const fetchStatus = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!active) return
      setUser(session?.user ?? null)
      if (session?.user) {
        const { data: cart } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("user_id", session.user.id)
        if (active) {
          setCartCount((cart || []).reduce((sum, item) => sum + item.quantity, 0))
        }
      }
    }

    fetchStatus()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchStatus()
      } else {
        setCartCount(0)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase])

  useEffect(() => {
    return onEvent(CART_CHANGED, async () => {
      const {
        data: { user: u },
      } = await supabase.auth.getUser()
      if (u) {
        const { data: cart } = await supabase
          .from("cart_items")
          .select("quantity")
          .eq("user_id", u.id)
        setCartCount((cart || []).reduce((sum, item) => sum + item.quantity, 0))
      }
    })
  }, [supabase])

  // Don't render on admin, vendor dashboards to avoid covering specialized dashboard bottom controls
  if (pathname.startsWith("/admin") || pathname.startsWith("/vendor")) {
    return null
  }

  const isHome = pathname === "/"
  const isCategories = pathname === "/categories" || pathname.startsWith("/categories/")
  const isCart = pathname === "/cart"
  const isAccount =
    pathname.startsWith("/account") ||
    pathname.startsWith("/auth") ||
    pathname === "/sell"

  return (
    <div
      className={cn(
        "md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--paper)]/95 backdrop-blur-lg border-t border-[var(--rule)] pb-safe-offset-1 pt-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]",
        className
      )}
    >
      <nav className="grid grid-cols-4 items-center justify-around px-2 h-14" aria-label="Mobile Navigation">
        {/* 1. Home */}
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-all duration-200 active:scale-95",
            isHome
              ? "text-[var(--signal-ink)] font-semibold"
              : "text-[var(--ink-2)] hover:text-[var(--ink)] font-medium"
          )}
        >
          <div className={cn("relative p-1 rounded-full transition-colors", isHome && "bg-[var(--signal-wash)]")}>
            <Home className={cn("h-5 w-5", isHome && "stroke-[2.25px]")} />
          </div>
          <span className="text-[10px] tracking-tight leading-none">Home</span>
        </Link>

        {/* 2. Categories */}
        <Link
          href="/categories"
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-all duration-200 active:scale-95",
            isCategories
              ? "text-[var(--signal-ink)] font-semibold"
              : "text-[var(--ink-2)] hover:text-[var(--ink)] font-medium"
          )}
        >
          <div className={cn("relative p-1 rounded-full transition-colors", isCategories && "bg-[var(--signal-wash)]")}>
            <LayoutGrid className={cn("h-5 w-5", isCategories && "stroke-[2.25px]")} />
          </div>
          <span className="text-[10px] tracking-tight leading-none">Categories</span>
        </Link>

        {/* 3. Cart */}
        <button
          type="button"
          onClick={() => {
            if (user) {
              openCartPanel()
            } else {
              router.push("/cart")
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-all duration-200 active:scale-95",
            isCart
              ? "text-[var(--signal-ink)] font-semibold"
              : "text-[var(--ink-2)] hover:text-[var(--ink)] font-medium"
          )}
        >
          <div className={cn("relative p-1 rounded-full transition-colors", isCart && "bg-[var(--signal-wash)]")}>
            <ShoppingBag className={cn("h-5 w-5", isCart && "stroke-[2.25px]")} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--brand-green)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight leading-none">Cart</span>
        </button>

        {/* 4. Profile / Account */}
        <Link
          href={user ? "/account" : "/auth/login"}
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-all duration-200 active:scale-95",
            isAccount
              ? "text-[var(--signal-ink)] font-semibold"
              : "text-[var(--ink-2)] hover:text-[var(--ink)] font-medium"
          )}
        >
          <div className={cn("relative p-1 rounded-full transition-colors", isAccount && "bg-[var(--signal-wash)]")}>
            <User className={cn("h-5 w-5", isAccount && "stroke-[2.25px]")} />
          </div>
          <span className="text-[10px] tracking-tight leading-none">{user ? "Profile" : "Account"}</span>
        </Link>
      </nav>
    </div>
  )
}
