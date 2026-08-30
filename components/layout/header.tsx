"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Search, ShoppingBag, User, Menu, Heart } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { CartDrawer } from "@/components/layout/cart-drawer"
import { CART_CHANGED, WISHLIST_CHANGED, onEvent, openCartPanel } from "@/lib/cart-events"
import type { User as SupabaseUser } from "@supabase/supabase-js"

const NAV = [
  { name: "Shop", href: "/products" },
  { name: "Categories", href: "/categories" },
  { name: "New", href: "/products?sort=newest" },
  { name: "Journal", href: "/blog" },
  { name: "About", href: "/about" },
]

export function Header() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [cartCount, setCartCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [role, setRole] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const refreshCounts = useCallback(
    async (userId: string) => {
      const [{ data: cart }, { count: wishes }] = await Promise.all([
        supabase.from("cart_items").select("quantity").eq("user_id", userId),
        supabase.from("wishlists").select("*", { count: "exact", head: true }).eq("user_id", userId),
      ])
      setCartCount((cart || []).reduce((sum, item) => sum + item.quantity, 0))
      setWishlistCount(wishes || 0)
    },
    [supabase],
  )

  useEffect(() => {
    let active = true

    const bootstrap = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!active) return
      setUser(session?.user ?? null)
      if (session?.user) {
        refreshCounts(session.user.id)
        supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single()
          .then(({ data }) => active && setRole(data?.role ?? null))
      }
    }

    bootstrap()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        refreshCounts(session.user.id)
      } else {
        setCartCount(0)
        setWishlistCount(0)
        setRole(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase, refreshCounts])

  // Any surface that mutates the cart or wishlist tells us to re-read.
  useEffect(
    () =>
      onEvent(CART_CHANGED, async () => {
        const {
          data: { user: u },
        } = await supabase.auth.getUser()
        if (u) refreshCounts(u.id)
      }),
    [supabase, refreshCounts],
  )
  useEffect(
    () =>
      onEvent(WISHLIST_CHANGED, async () => {
        const {
          data: { user: u },
        } = await supabase.auth.getUser()
        if (u) refreshCounts(u.id)
      }),
    [supabase, refreshCounts],
  )

  // The hairline under the header only appears once the page has moved, so the
  // header sits on the hero without drawing a line across it.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [pathname])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    router.refresh()
    router.push("/")
  }

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const term = query.trim()
    if (!term) return
    setSearchOpen(false)
    router.push(`/search?q=${encodeURIComponent(term)}`)
  }

  const isActive = (href: string) => {
    const base = href.split("?")[0]
    if (base === "/products") return pathname === "/products"
    return pathname === base || pathname.startsWith(`${base}/`)
  }

  return (
    <>
      {/* Factual, not urgent: these two terms are always true of the store. */}
      <div className="bg-[var(--ink)] text-[var(--paper)] text-center py-2 text-[0.6875rem] tracking-[0.02em]">
        Free delivery over Rs. 5,000 · Cash on delivery nationwide
      </div>

      <header
        data-scrolled={scrolled}
        className="sticky top-0 z-50 w-full bg-[var(--paper)]/85 backdrop-blur-xl supports-[backdrop-filter]:bg-[var(--paper)]/75 border-b border-transparent data-[scrolled=true]:border-[var(--rule)] transition-[border-color] duration-[var(--dur)] ease-[var(--ease-out)]"
      >
        <div className="shell">
          <div className="flex h-16 items-center justify-between gap-2">
            <div className="flex items-center flex-1 md:w-1/4 md:flex-none">
              <Link href="/" className="flex items-center shrink-0" aria-label="Tech Accessories Nepal, home">
                <img src="/logo-mark.png" alt="Tech Accessories Nepal" className="h-9 sm:h-10 w-auto object-contain" />
              </Link>
            </div>

            <nav className="hidden md:flex items-center justify-center gap-8 w-1/2 text-[0.875rem] font-medium" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  data-active={isActive(item.href)}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="nav-item"
                >
                  {item.name}
                </Link>
              ))}
            </nav>

            <div className="flex items-center justify-end gap-1 sm:gap-2 flex-1 md:w-1/4 md:flex-none">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
                className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
              >
                <Search className="h-5 w-5" strokeWidth={1.25} />
              </button>

              <Link
                href={user ? "/account/wishlist" : "/auth/login"}
                aria-label={`Saved items${wishlistCount > 0 ? `, ${wishlistCount}` : ""}`}
                className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors relative"
              >
                <Heart className="h-5 w-5" strokeWidth={1.25} />
                {wishlistCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />
                )}
              </Link>

              <button
                type="button"
                onClick={() => (user ? openCartPanel() : router.push("/auth/login?redirect=/cart"))}
                aria-label={`Cart${cartCount > 0 ? `, ${cartCount} item${cartCount === 1 ? "" : "s"}` : ", empty"}`}
                className="hidden md:flex h-9 sm:h-10 px-1.5 sm:px-2 items-center justify-center gap-1.5 text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={1.25} />
                {cartCount > 0 && <span className="text-[0.75rem] tabular-nums font-medium">{cartCount}</span>}
              </button>

              <div className="hidden md:block">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Account menu"
                    className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                  >
                    <User className="h-5 w-5" strokeWidth={1.25} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem asChild>
                      <Link href="/account">Account</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/orders">Orders</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/wishlist">Saved</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {role === "vendor" ? (
                      <DropdownMenuItem asChild>
                        <Link href="/vendor">Seller dashboard</Link>
                      </DropdownMenuItem>
                    ) : role !== "admin" ? (
                      <DropdownMenuItem asChild>
                        <Link href="/sell">Sell with us</Link>
                      </DropdownMenuItem>
                    ) : null}
                    {role === "admin" && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin">Admin</Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>Sign out</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href="/auth/login"
                  className="hidden sm:inline-flex items-center h-10 px-3 text-[0.875rem] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                >
                  Sign in
                </Link>
              )}
              </div>

              <button
                type="button"
                className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center md:hidden text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" strokeWidth={1.25} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Search — a full-width sheet so the field is the only thing on screen */}
      <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
        <SheetContent side="top" className="h-auto p-0 border-b border-[var(--rule)]">
          <SheetTitle className="sr-only">Search products</SheetTitle>
          <form onSubmit={submitSearch} className="shell py-8">
            <div className="flex items-center gap-4 border-b border-[var(--rule-strong)] pb-3">
              <Search className="h-5 w-5 text-[var(--ink-3)] shrink-0" strokeWidth={1.6} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, brands, categories"
                autoFocus
                aria-label="Search products"
                className="flex-1 bg-transparent border-0 outline-none text-lg sm:text-2xl font-display tracking-[-0.03em] placeholder:text-[var(--ink-3)] placeholder:font-normal"
              />
              <Button type="submit" size="sm" disabled={!query.trim()}>
                Search
              </Button>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4">
              {["Headphones", "Chargers", "Phone cases", "Keyboards", "Power banks"].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => router.push(`/search?q=${encodeURIComponent(term)}`)}
                  className="t-meta hover:text-[var(--ink)] transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Mobile navigation */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[min(20rem,85vw)] p-0 gap-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex flex-col h-full">
            <div className="h-16 flex items-center px-6 border-b border-[var(--rule)]">
              <Link href="/" className="flex items-center" onClick={() => setMenuOpen(false)} aria-label="Tech Accessories Nepal, home">
                <img src="/logo-mark.png" alt="Tech Accessories Nepal" className="h-9 w-auto object-contain" />
              </Link>
            </div>

            <nav className="flex-1 overflow-y-auto py-2" aria-label="Mobile">
              {NAV.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block px-6 py-4 font-display text-2xl font-bold tracking-[-0.03em] hover:text-[var(--signal-ink)] transition-colors"
                >
                  {item.name}
                </Link>
              ))}
              <div className="mt-4 pt-4 border-t border-[var(--rule)]">
                {[
                  { name: "Orders", href: "/account/orders" },
                  { name: "Saved items", href: "/account/wishlist" },
                  { name: "Sell with us", href: "/sell" },
                ].map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="block px-6 py-2.5 t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </nav>

            {!user && (
              <div className="p-6 border-t border-[var(--rule)] grid grid-cols-2 gap-2">
                <Button variant="outline" asChild>
                  <Link href="/auth/login" onClick={() => setMenuOpen(false)}>
                    Sign in
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/auth/sign-up" onClick={() => setMenuOpen(false)}>
                    Create account
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <CartDrawer />
    </>
  )
}
