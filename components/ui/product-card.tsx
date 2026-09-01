"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { WishlistButton } from "@/components/ui/wishlist-button"
import { ShoppingCart, Star, Check, Sparkles, Zap } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { notifyCartChanged } from "@/lib/cart-events"
import type { Product } from "@/lib/types"

interface ProductCardProps {
  product: Product
  className?: string
}

export function ProductCard({ product, className }: ProductCardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [buyingNow, setBuyingNow] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const ensureInCart = async (): Promise<boolean> => {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to add items to your cart.",
        variant: "destructive",
      })
      return false
    }

    const { data: existingItem, error: fetchError } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .maybeSingle()

    if (fetchError) throw fetchError

    if (existingItem) {
      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: existingItem.quantity + 1 })
        .eq("id", existingItem.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from("cart_items").insert({
        user_id: user.id,
        product_id: product.id,
        quantity: 1,
      })
      if (error) throw error
    }

    return true
  }

  const addToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsLoading(true)

    try {
      const ok = await ensureInCart()
      if (!ok) return

      setAddedToCart(true)
      notifyCartChanged()
      setTimeout(() => setAddedToCart(false), 1500)

      toast({
        title: "Added to cart",
        description: `${product.name} added to your cart.`,
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const buyNow = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setBuyingNow(true)

    try {
      const ok = await ensureInCart()
      if (!ok) {
        setBuyingNow(false)
        return
      }

      notifyCartChanged()
      router.push("/checkout")
    } catch {
      setBuyingNow(false)
      toast({
        title: "Error",
        description: "Failed to start checkout. Please try again.",
        variant: "destructive",
      })
    }
  }

  const discountPercentage = product.original_price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : 0

  const isOutOfStock = product.stock_quantity === 0
  const isLowStock =
    product.stock_quantity > 0 &&
    product.stock_quantity <= (product.low_stock_threshold || 5)

  const isNew = (() => {
    const created = new Date(product.created_at)
    const diffDays = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays <= 14
  })()

  return (
    <article
      className={cn(
        "group relative flex flex-col bg-transparent border border-[var(--rule)] rounded-sm overflow-hidden hover:border-[var(--signal)]/50 hover:shadow-md transition-all duration-300",
        className
      )}
    >
      {/* ── Image area (fitted edge-to-edge to the top of the outer card) ── */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-transparent border-b border-[var(--rule)]">
        <Link
          href={`/products/${product.id}`}
          aria-label={`View ${product.name}`}
          className="absolute inset-0 z-0"
          tabIndex={-1}
        />

        {/* Product image with refined hover interaction */}
        <Image
          src={product.image_url || "/placeholder.svg?height=500&width=400"}
          alt={product.name}
          fill
          sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-all duration-700 ease-[var(--ease-out)] group-hover:scale-[1.06]"
        />

        {/* Badges — top left */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10 pointer-events-none">
          {discountPercentage > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wider bg-[var(--signal)] text-white shadow-sm rounded-sm">
              -{discountPercentage}%
            </span>
          )}
          {!discountPercentage && isNew && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wider bg-[var(--brand-green)] text-white shadow-sm rounded-sm">
              <Sparkles className="h-2.5 w-2.5" />
              New
            </span>
          )}
        </div>

        {/* Quick actions — top right */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <WishlistButton
            productId={product.id}
            className="h-8 w-8 flex items-center justify-center bg-[var(--paper)]/95 backdrop-blur-md text-[var(--ink-2)] hover:text-[var(--signal-ink)] hover:bg-[var(--paper)] transition-all duration-200 shadow-sm rounded-sm border border-[var(--rule)]"
          />
        </div>

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-[var(--paper)]/75 backdrop-blur-[1px] flex items-center justify-center z-20">
            <span className="px-2.5 py-1 bg-[var(--paper)] border border-[var(--rule)] text-[var(--ink)] text-[0.625rem] font-bold uppercase tracking-widest rounded-sm">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* ── Product info area with rich typography and hierarchy ── */}
      <div className="flex flex-col flex-1 justify-between gap-3 p-3 sm:p-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] font-semibold text-[var(--signal-ink)] uppercase tracking-wider truncate">
              {product.brand || (product.categories ? product.categories.name : null) || "Accessories"}
            </span>

            {/* Stock status indicator */}
            {!isOutOfStock ? (
              <span className="inline-flex items-center gap-1 text-[0.625rem] font-medium text-[var(--brand-green)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-green)]" />
                In stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[0.625rem] font-medium text-[var(--ink-3)]">
                Out of stock
              </span>
            )}
          </div>

          <Link href={`/products/${product.id}`} className="block group/title">
            <h3 className="font-display text-[0.9375rem] font-bold text-[var(--ink)] line-clamp-2 group-hover/title:text-[var(--signal-ink)] transition-colors duration-200 leading-snug">
              {product.name}
            </h3>
          </Link>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--rule)]">
            {/* Price row */}
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-[1.0625rem] font-extrabold tracking-tight text-[var(--ink)]">
                Rs.&nbsp;{product.price.toLocaleString()}
              </span>
              {product.original_price && product.original_price > product.price && (
                <span className="text-[0.6875rem] font-medium text-[var(--ink-3)] line-through">
                  Rs.&nbsp;{product.original_price.toLocaleString()}
                </span>
              )}
            </div>

            {product.review_count && product.review_count > 0 ? (
              <div
                className="flex items-center gap-1 shrink-0 px-1.5 py-0.5 rounded-sm bg-[var(--signal-wash)]"
                aria-label={`${product.avg_rating?.toFixed(1)} out of 5 stars, ${product.review_count} reviews`}
              >
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-[0.6875rem] font-bold tabular-nums text-[var(--ink)]">
                  {product.avg_rating?.toFixed(1)}
                </span>
              </div>
            ) : null}
          </div>

          {!isOutOfStock && isLowStock && (
            <p className="text-[0.625rem] font-semibold text-amber-600 dark:text-amber-400 mt-1.5 tracking-wide">
              ⚡ Only {product.stock_quantity} left in stock
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-2 mt-3">
            <Button
              type="button"
              variant="signal"
              size="sm"
              onClick={buyNow}
              disabled={isOutOfStock || buyingNow}
              className="flex-1 font-semibold"
            >
              {buyingNow ? (
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
              ) : (
                <Zap className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              {buyingNow ? "Processing..." : "Buy Now"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={addToCart}
              disabled={isLoading || isOutOfStock}
              aria-label={`Add ${product.name} to cart`}
              className="shrink-0"
            >
              {addedToCart ? (
                <Check className="h-4 w-4 text-[var(--brand-green)]" strokeWidth={2.5} />
              ) : isLoading ? (
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
              ) : (
                <ShoppingCart className="h-4 w-4" strokeWidth={1.75} />
              )}
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
