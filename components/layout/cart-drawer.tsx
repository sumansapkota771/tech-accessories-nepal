"use client"

import { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Minus, Plus, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { CART_CHANGED, CART_OPEN, notifyCartChanged, onEvent } from "@/lib/cart-events"
import { formatNPR } from "@/lib/currency"

interface DrawerLine {
  id: string
  quantity: number
  product: {
    id: string
    name: string
    price: number
    image_url: string | null
    stock_quantity: number
    brand: string | null
  }
}

/**
 * The cart stays one click away from every page. Opening it never leaves the
 * page the shopper is on, so browsing survives a change of mind about
 * quantity — the friction the brief asks us to remove.
 */
export function CartDrawer() {
  const [open, setOpen] = useState(false)
  const [lines, setLines] = useState<DrawerLine[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const supabase = createClient()

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setLines([])
      setLoading(false)
      return
    }

    const { data } = await supabase
      .from("cart_items")
      .select("id, quantity, products ( id, name, price, image_url, stock_quantity, brand )")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    const rows = (data || [])
      .map((row: { id: string; quantity: number; products: unknown }) => ({
        id: row.id as string,
        quantity: row.quantity as number,
        product: row.products as unknown as DrawerLine["product"],
      }))
      .filter((row: { product: unknown }) => row.product)

    setLines(rows)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    if (open) {
      setLoading(true)
      load()
    }
  }, [open, load])

  useEffect(() => onEvent(CART_OPEN, () => setOpen(true)), [])
  useEffect(() => onEvent(CART_CHANGED, () => { if (open) load() }), [open, load])

  const setQuantity = async (line: DrawerLine, next: number) => {
    if (next < 1 || next > line.product.stock_quantity) return
    setBusy(line.id)
    setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, quantity: next } : l)))
    await supabase.from("cart_items").update({ quantity: next }).eq("id", line.id)
    notifyCartChanged()
    setBusy(null)
  }

  const remove = async (line: DrawerLine) => {
    setBusy(line.id)
    setLines((prev) => prev.filter((l) => l.id !== line.id))
    await supabase.from("cart_items").delete().eq("id", line.id)
    notifyCartChanged()
    setBusy(null)
  }

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)
  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const FREE_DELIVERY_AT = 5000
  const toFreeDelivery = Math.max(0, FREE_DELIVERY_AT - subtotal)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full sm:max-w-[26rem] p-0 gap-0">
        <SheetTitle className="sr-only">Your cart</SheetTitle>

        <header className="flex items-center justify-between px-6 h-16 border-b border-[var(--rule)]">
          <p className="t-label">
            Cart{count > 0 ? <span className="text-[var(--ink-3)]"> · {count}</span> : null}
          </p>
        </header>

        {loading ? (
          <div className="flex-1 px-6 py-6 space-y-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="h-20 w-20 bg-[var(--paper-sunk)] animate-pulse" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 w-3/4 bg-[var(--paper-sunk)] animate-pulse" />
                  <div className="h-3 w-1/3 bg-[var(--paper-sunk)] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : lines.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <p className="t-subheading mb-2">Nothing here yet</p>
            <p className="t-body mb-6 max-w-[24ch]">
              Items you add will stay in your cart across visits.
            </p>
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/products">Browse everything</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <ul>
                {lines.map((line) => (
                  <li
                    key={line.id}
                    data-busy={busy === line.id}
                    className="flex gap-4 px-6 py-5 border-b border-[var(--rule)] data-[busy=true]:opacity-50 transition-opacity"
                  >
                    <Link
                      href={`/products/${line.product.id}`}
                      onClick={() => setOpen(false)}
                      className="media-field h-20 w-20 shrink-0"
                    >
                      <Image
                        src={line.product.image_url || "/placeholder.svg"}
                        alt=""
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/products/${line.product.id}`}
                          onClick={() => setOpen(false)}
                          className="t-product line-clamp-2 hover:text-[var(--signal-ink)] transition-colors"
                        >
                          {line.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(line)}
                          aria-label={`Remove ${line.product.name} from cart`}
                          className="text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors shrink-0 -mt-0.5"
                        >
                          <X className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>

                      {line.product.brand && (
                        <p className="t-meta mt-0.5">{line.product.brand}</p>
                      )}

                      <div className="mt-auto pt-3 flex items-center justify-between">
                        <div className="flex items-center border border-[var(--rule)] rounded-sm">
                          <button
                            type="button"
                            onClick={() => setQuantity(line, line.quantity - 1)}
                            disabled={line.quantity <= 1}
                            aria-label="Decrease quantity"
                            className="h-8 w-8 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] disabled:opacity-30 transition-colors"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <span className="w-8 text-center text-[0.8125rem] tabular-nums" aria-live="polite">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuantity(line, line.quantity + 1)}
                            disabled={line.quantity >= line.product.stock_quantity}
                            aria-label="Increase quantity"
                            className="h-8 w-8 flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] disabled:opacity-30 transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                        <span className="t-price">{formatNPR(line.product.price * line.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <footer className="border-t border-[var(--rule)] px-6 py-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="t-label">Subtotal</span>
                <span className="t-price text-base">{formatNPR(subtotal)}</span>
              </div>

              <p className="t-meta">
                {toFreeDelivery > 0
                  ? `Rs. ${toFreeDelivery.toLocaleString()} more for free delivery. Shipping and VAT calculated at checkout.`
                  : "This order qualifies for free delivery. VAT calculated at checkout."}
              </p>

              <div className="grid gap-2">
                <Button asChild variant="signal" size="lg" onClick={() => setOpen(false)}>
                  <Link href="/checkout">Checkout</Link>
                </Button>
                <Button asChild variant="outline" onClick={() => setOpen(false)}>
                  <Link href="/cart">View full cart</Link>
                </Button>
              </div>
            </footer>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
