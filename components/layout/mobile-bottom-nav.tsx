"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Home, LayoutGrid, ShoppingBag, User, Heart } from "lucide-react"
import type { Session, AuthChangeEvent } from "@supabase/supabase-js"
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
          setCartCount(
            (cart || []).reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0),
          )
        }
      }
    }

    fetchStatus()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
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
        setCartCount(
          (cart || []).reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0),
        )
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
        "md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--paper)]/98 backdrop-blur-xl border-t border-[var(--rule)] pb-safe-offset-1 shadow-[0_-8px_32px_rgba(0,0,0,0.08)]",
        className
      )}
    >
      <nav className="grid grid-cols-4 items-center justify-around px-3 h-16" aria-label="Mobile Navigation">
        {/* 1. Home */}
        <Link
          href="/"
          className="flex flex-col items-center justify-center gap-0.5 py-2 px-2 transition-colors active:scale-95"
        >
          <Home
            className={cn(
              "h-[1.125rem] w-[1.125rem] transition-colors",
              isHome ? "text-[var(--signal-ink)]" : "text-[var(--ink-2)]"
            )}
            strokeWidth={isHome ? 2.5 : 1.75}
          />
          <span
            className={cn(
              "text-[10px] tracking-tight leading-none transition-colors",
              isHome ? "text-[var(--signal-ink)] font-semibold" : "text-[var(--ink-2)]"
            )}
          >
            Home
          </span>
        </Link>

        {/* 2. Categories */}
        <Link
          href="/categories"
          className="flex flex-col items-center justify-center gap-0.5 py-2 px-2 transition-colors active:scale-95"
        >
          <LayoutGrid
            className={cn(
              "h-[1.125rem] w-[1.125rem] transition-colors",
              isCategories ? "text-[var(--signal-ink)]" : "text-[var(--ink-2)]"
            )}
            strokeWidth={isCategories ? 2.5 : 1.75}
          />
          <span
            className={cn(
              "text-[10px] tracking-tight leading-none transition-colors",
              isCategories ? "text-[var(--signal-ink)] font-semibold" : "text-[var(--ink-2)]"
            )}
          >
            Browse
          </span>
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
          className="relative flex flex-col items-center justify-center gap-0.5 py-2 px-2 transition-colors active:scale-95"
        >
          <ShoppingBag
            className={cn(
              "h-[1.125rem] w-[1.125rem] transition-colors",
              isCart ? "text-[var(--signal-ink)]" : "text-[var(--ink-2)]"
            )}
            strokeWidth={isCart ? 2.5 : 1.75}
          />
          {cartCount > 0 && (
            <span className="absolute top-0.5 right-[calc(50%-1.1rem)] min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--brand-green)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-md animate-in fade-in zoom-in duration-300">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
          <span
            className={cn(
              "text-[10px] tracking-tight leading-none transition-colors",
              isCart ? "text-[var(--signal-ink)] font-semibold" : "text-[var(--ink-2)]"
            )}
          >
            Cart
          </span>
        </button>

        {/* 4. Profile / Account */}
        <Link
          href={user ? "/account" : "/auth/login"}
          className="flex flex-col items-center justify-center gap-0.5 py-2 px-2 transition-colors active:scale-95"
        >
          <User
            className={cn(
              "h-[1.125rem] w-[1.125rem] transition-colors",
              isAccount ? "text-[var(--signal-ink)]" : "text-[var(--ink-2)]"
            )}
            strokeWidth={isAccount ? 2.5 : 1.75}
          />
          <span
            className={cn(
              "text-[10px] tracking-tight leading-none transition-colors",
              isAccount ? "text-[var(--signal-ink)] font-semibold" : "text-[var(--ink-2)]"
            )}
          >
            Account
          </span>
        </Link>
      </nav>
    </div>
  )
}
