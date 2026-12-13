"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { User, Package, Settings, Heart, LogOut, Star, Bell, MapPin } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export function AccountSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const menuItems = [
    {
      href: "/account",
      label: "Overview",
      icon: User,
      active: pathname === "/account",
    },
    {
      href: "/account/orders",
      label: "My Orders",
      icon: Package,
      active: pathname === "/account/orders",
    },
    {
      href: "/account/notifications",
      label: "Notifications",
      icon: Bell,
      active: pathname === "/account/notifications",
    },
    {
      href: "/account/addresses",
      label: "Addresses",
      icon: MapPin,
      active: pathname === "/account/addresses",
    },
    {
      href: "/account/profile",
      label: "Profile Settings",
      icon: Settings,
      active: pathname === "/account/profile",
    },
    {
      href: "/account/wishlist",
      label: "Wishlist",
      icon: Heart,
      active: pathname === "/account/wishlist",
    },
    {
      href: "/account/reviews",
      label: "My Reviews",
      icon: Star,
      active: pathname === "/account/reviews",
    },
  ]

  return (
    <>
      {/* Mobile: Horizontal scrolling tab strip */}
      <div className="lg:hidden mb-6 w-full max-w-full overflow-hidden">
        <div
          className="flex gap-2 overflow-x-auto pb-1 -mb-1 scrollbar-none"
          style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
        >
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-all shrink-0 rounded-sm border ${
                item.active
                  ? "bg-[var(--signal-wash)] border-[var(--signal)]/30 text-[var(--signal-ink)]"
                  : "border-[var(--rule)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--rule-strong)] bg-[var(--paper-sunk)]"
              }`}
            >
              <item.icon className="h-4 w-4" strokeWidth={1.75} />
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop: Vertical sidebar */}
      <div className="hidden lg:block rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] overflow-hidden">
        <nav className="p-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 text-sm transition-all border-l-2 ${
                item.active
                  ? "border-[var(--ink)] text-[var(--ink)] font-semibold bg-[var(--paper-sunk)]"
                  : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--paper-sunk)]/50"
              }`}
            >
              <item.icon
                className={`h-4 w-4 shrink-0 ${item.active ? "text-[var(--ink)]" : "text-[var(--ink-3)]"}`}
                strokeWidth={1.5}
              />
              {item.label}
            </Link>
          ))}

          <div className="mt-2 pt-2 border-t border-[var(--rule)]">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-3 px-4 py-3 rounded-sm text-sm w-full text-[var(--critical)] hover:bg-[var(--paper-raised)/0.5] transition-all"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              Sign Out
            </button>
          </div>
        </nav>
      </div>
    </>
  )
}
