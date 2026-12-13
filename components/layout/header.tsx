"use client"

import type React from "react"
import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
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
import { Search, ShoppingBag, User, Menu, Heart, ChevronDown, ArrowRight, Bell } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { CartDrawer } from "@/components/layout/cart-drawer"
import { CART_CHANGED, WISHLIST_CHANGED, onEvent, openCartPanel } from "@/lib/cart-events"
import type { User as SupabaseUser, Session, AuthChangeEvent } from "@supabase/supabase-js"
import type { SiteNavNode } from "@/lib/types"

const FALLBACK_NAV: SiteNavNode[] = [
  { id: "shop", label: "Shop", type: "link", href: "/products", badge: null, opensInNewTab: false, children: [] },
  { id: "categories", label: "Categories", type: "link", href: "/categories", badge: null, opensInNewTab: false, children: [] },
  { id: "new", label: "New", type: "link", href: "/products?sort=newest", badge: null, opensInNewTab: false, children: [] },
  { id: "journal", label: "Journal", type: "link", href: "/tech-articles", badge: null, opensInNewTab: false, children: [] },
]

function hasChildren(node: SiteNavNode) {
  return node.children.length > 0
}

function MegaMenuPanel({ node }: { node: SiteNavNode }) {
  if (node.type === "category_menu") {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
            {node.children.map((child) => (
              <li key={child.id}>
                <Link href={child.href ?? `/categories`} className="group flex items-center justify-between gap-2 py-1 text-[0.875rem] font-medium text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
                  {child.label}
                  <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" strokeWidth={1.5} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-1 md:border-l md:border-[var(--rule)] md:pl-8 flex flex-col gap-3">
          <p className="t-meta text-[var(--ink-3)] uppercase tracking-widest">Collections</p>
          <Link href="/categories" className="group inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[var(--signal-ink)]">
            View all categories
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
          </Link>
          <Link href="/products?deals=1" className="group inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
            Shop all products
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
          </Link>
        </div>
      </div>
    )
  }

  if (node.type === "brand_menu") {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-3">
            {node.children.map((child) => (
              <li key={child.id}>
                <Link href={child.href ?? `/brands`} className="block py-1 text-[0.875rem] font-medium text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
                  {child.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-1 md:border-l md:border-[var(--rule)] md:pl-8 flex flex-col gap-3">
          <p className="t-meta text-[var(--ink-3)] uppercase tracking-widest">Brands</p>
          <Link href="/brands" className="group inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[var(--signal-ink)]">
            View all brands
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
          </Link>
        </div>
      </div>
    )
  }

  if (node.type === "group" || node.children.length > 0) {
    const links = node.children
    return (
      <div className="grid gap-6 md:grid-cols-4">
        {/* First child block projected wide, the rest as simple links */}
        <div className="md:col-span-2">
          {links.slice(0, 4).map((child) => (
            <Link key={child.id} href={child.href ?? "#"} className="block py-1 text-[0.875rem] font-medium text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
              {child.label}
            </Link>
          ))}
        </div>
        <div className="md:col-span-2">
          {links.slice(4).map((child) => (
            <Link key={child.id} href={child.href ?? "#"} className="block py-1 text-[0.875rem] font-medium text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
              {child.label}
            </Link>
          ))}
        </div>
      </div>
    )
  }

  return null
}

function MobileNavList({ nav, onNavigate }: { nav: SiteNavNode[]; onNavigate: () => void }) {
  const [openKeys, setOpenKeys] = useState<string[]>([])

  const toggle = (id: string) =>
    setOpenKeys((keys) => (keys.includes(id) ? keys.filter((k) => k !== id) : [...keys, id]))

  const renderNode = (node: SiteNavNode, depth: number) => {
    const isOpen = openKeys.includes(node.id)
    const withChildren = hasChildren(node)

    return (
      <div key={node.id}>
        {withChildren ? (
          <>
            <button
              type="button"
              onClick={() => toggle(node.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between px-6 py-4 text-left font-display text-2xl font-bold tracking-[-0.03em] hover:text-[var(--signal-ink)] transition-colors"
            >
              <span>{node.label}</span>
              <ChevronDown className={cn("h-5 w-5 text-[var(--ink-3)] transition-transform", isOpen && "rotate-180")} strokeWidth={2} />
            </button>
            {isOpen && (
              <div className={cn(depth > 0 && "pl-6")}>
                <div className="border-l border-[var(--rule)] ml-6">
                  {node.children.map((child) => renderNode(child, depth + 1))}
                </div>
                {node.href && (
                  <Link
                    href={node.href}
                    onClick={onNavigate}
                    className="block px-6 py-2.5 t-label text-[var(--signal-ink)]"
                  >
                    View all
                  </Link>
                )}
              </div>
            )}
          </>
        ) : (
          <Link
            href={node.href ?? "#"}
            onClick={onNavigate}
            className={cn(
              "block px-6 py-3 transition-colors",
              depth === 0
                ? "font-display text-2xl font-bold tracking-[-0.03em] hover:text-[var(--signal-ink)]"
                : "font-medium text-[var(--ink-2)] hover:text-[var(--signal-ink)]",
            )}
          >
            {node.label}
          </Link>
        )}
      </div>
    )
  }

  return <>{nav.map((node) => renderNode(node, 0))}</>
}

const DEFAULT_ANNOUNCEMENT = {
  text: "Free delivery over Rs. 5,000 · Cash on delivery nationwide",
  url: null as string | null,
}

export function Header({
  nav = FALLBACK_NAV,
  announcement = DEFAULT_ANNOUNCEMENT,
}: {
  nav?: SiteNavNode[]
  announcement?: { text?: string | null; url?: string | null } | null
}) {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [cartCount, setCartCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [role, setRole] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const headerRef = useRef<HTMLElement>(null)
  const closeTimer = useRef<number | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const refreshCounts = useCallback(
    async (userId: string) => {
      const [{ data: cart }, { count: wishes }, { count: unread }] = await Promise.all([
        supabase.from("cart_items").select("quantity").eq("user_id", userId),
        supabase.from("wishlists").select("*", { count: "exact", head: true }).eq("user_id", userId),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("is_read", false),
      ])
      setUnreadCount(unread || 0)
      setCartCount(
        (cart || []).reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0),
      )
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
          .then(({ data }: { data: { role: string } | null }) => active && setRole(data?.role ?? null))
      }
    }

    bootstrap()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        refreshCounts(session.user.id)
      } else {
        setCartCount(0)
        setWishlistCount(0)
        setUnreadCount(0)
        setRole(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase, refreshCounts])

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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setActiveMenu(null)
  }, [pathname])

  // Keep the badges current as the buyer moves around.
  useEffect(() => {
    if (user) refreshCounts(user.id)
  }, [pathname, user, refreshCounts])

  // Outside click + Escape close the desktop mega menu.
  useEffect(() => {
    if (!activeMenu) return
    const onDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setActiveMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMenu(null)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [activeMenu])

  useEffect(() => () => { if (closeTimer.current) window.clearTimeout(closeTimer.current) }, [])

  const openMenu = (id: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    setActiveMenu(id)
  }
  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setActiveMenu(null), 160)
  }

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

  const isActive = (href: string | null) => {
    if (!href) return false
    const base = href.split("?")[0]
    if (base === "/products") return pathname === "/products"
    return pathname === base || pathname.startsWith(`${base}/`)
  }

  const activeNode = nav.find((n) => n.id === activeMenu)

  return (
    <>
      {/* Announcement bar — content managed from the admin panel */}
      {announcement?.text ? (
        announcement.url ? (
          <Link
            href={announcement.url}
            className="block bg-[var(--ink)] text-[var(--paper)] text-center py-1.5 text-[0.6875rem] tracking-[0.02em] hover:opacity-90 transition-opacity"
          >
            {announcement.text}
          </Link>
        ) : (
          <div className="bg-[var(--ink)] text-[var(--paper)] text-center py-1.5 text-[0.6875rem] tracking-[0.02em]">
            {announcement.text}
          </div>
        )
      ) : null}

      <header
        ref={headerRef}
        data-scrolled={scrolled}
        className="sticky top-0 z-50 w-full bg-[var(--paper)]/85 backdrop-blur-xl supports-[backdrop-filter]:bg-[var(--paper)]/75 border-b border-transparent data-[scrolled=true]:border-[var(--rule)] transition-[border-color] duration-[var(--dur)] ease-[var(--ease-out)]"
      >
        <div className="shell">
          <div className="flex h-14 items-center justify-between gap-2">
            <div className="flex items-center flex-1 md:w-1/4 md:flex-none">
              <Link href="/" className="flex items-center shrink-0" aria-label="Tech Accessories Nepal, home">
                <Image
                  src="/logo-mark.png"
                  alt="Tech Accessories Nepal"
                  width={40}
                  height={40}
                  priority
                  className="h-9 sm:h-10 w-auto object-contain"
                />
              </Link>
            </div>

            <nav className="hidden lg:flex items-center justify-center gap-9 xl:gap-11 w-1/2" aria-label="Main">
              {nav.map((item) => (
                <div
                  key={item.id}
                  className="relative h-14 flex items-center"
                  onMouseEnter={() => openMenu(item.id)}
                  onMouseLeave={scheduleClose}
                >
                  <Link
                    href={item.href ?? "#"}
                    target={item.opensInNewTab ? "_blank" : undefined}
                    onFocus={() => openMenu(item.id)}
                    data-active={hasChildren(item) ? activeMenu === item.id : isActive(item.href)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    aria-expanded={hasChildren(item) ? activeMenu === item.id : undefined}
                    className={cn("nav-item inline-flex items-center gap-1 whitespace-nowrap", hasChildren(item) && "text-[0.875rem]")}
                  >
                    {item.label}
                    {item.badge && (
                      <span className="ml-0.5 inline-flex items-center px-1.5 py-px rounded-full text-[0.5625rem] font-bold uppercase tracking-wider bg-[var(--signal)] text-white">
                        {item.badge}
                      </span>
                    )}
                    {hasChildren(item) && (
                      <ChevronDown
                        className={cn("h-3.5 w-3.5 text-[var(--ink-3)] transition-transform", activeMenu === item.id && "rotate-180")}
                        strokeWidth={2}
                      />
                    )}
                  </Link>
                </div>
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

              {user && (
                <Link
                  href="/account/notifications"
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                  className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors relative"
                >
                  <Bell className="h-5 w-5" strokeWidth={1.25} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />
                  )}
                </Link>
              )}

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
                className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center lg:hidden text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" strokeWidth={1.25} />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop mega menu panel — spans full width under the header */}
        {activeNode && hasChildren(activeNode) && (
          <div
            onMouseEnter={() => openMenu(activeNode.id)}
            onMouseLeave={scheduleClose}
            className="absolute left-0 right-0 top-full border-b border-[var(--rule)] bg-[var(--paper)] backdrop-blur-xl supports-[backdrop-filter]:bg-[var(--paper)] shadow-xl"
          >
            <div className="shell band-tight">
              <div className="flex items-center justify-between gap-6 pb-4 border-b border-[var(--rule)]">
                <p className="t-label text-[var(--ink-3)] uppercase tracking-widest">{activeNode.label}</p>
              </div>
              <div className="py-7">
                <MegaMenuPanel node={activeNode} />
              </div>
            </div>
          </div>
        )}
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
                <Image
                  src="/logo-mark.png"
                  alt="Tech Accessories Nepal"
                  width={36}
                  height={36}
                  className="h-9 w-auto object-contain"
                />
              </Link>
            </div>

            <nav className="flex-1 overflow-y-auto py-2" aria-label="Mobile">
              <MobileNavList nav={nav} onNavigate={() => setMenuOpen(false)} />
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