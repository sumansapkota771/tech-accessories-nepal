"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { WishlistButton } from "@/components/ui/wishlist-button"
import { ShoppingCart, Star, Check } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import type { Product } from "@/lib/types"

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const addToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to add items to your cart.",
          variant: "destructive",
        })
        return
      }

      const { error } = await supabase.from("cart_items").upsert(
        {
          user_id: user.id,
          product_id: product.id,
          quantity: 1,
        },
        {
          onConflict: "user_id,product_id",
        },
      )

      if (error) throw error

      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 1500)

      toast({
        title: "Added to cart",
        description: `${product.name} added to your cart.`,
      })
    } catch (error) {
      console.error("Error adding to cart:", error)
      toast({
        title: "Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const discountPercentage = product.original_price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : 0

  const isOutOfStock = product.stock_quantity === 0
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity <= (product.low_stock_threshold || 5)

  const isNew = (() => {
    const created = new Date(product.created_at)
    const now = new Date()
    const diffDays = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays <= 14
  })()

  return (
    <div className="group relative flex flex-col">
      {/* Image Area */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--paper-sunk)] mb-4">
        <Link href={`/products/${product.id}`} aria-label={`View ${product.name}`} className="block absolute inset-0">
          <Image
            src={product.image_url || "/placeholder.svg?height=500&width=400"}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discountPercentage > 0 && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--signal)] text-white">
              -{discountPercentage}%
            </span>
          )}
          {!discountPercentage && isNew && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--ink)] text-[var(--paper)]">
              New
            </span>
          )}
          {product.is_featured && !discountPercentage && !isNew && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--paper)] text-[var(--ink)] border border-[var(--rule)]">
              Featured
            </span>
          )}
        </div>

        {/* Quick Actions (Hover) */}
        <div className="absolute top-3 right-3 flex flex-col gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-x-2 group-hover:translate-x-0">
          <WishlistButton
            productId={product.id}
            className="h-8 w-8 rounded-full bg-[var(--paper)]/90 backdrop-blur text-[var(--ink)] shadow-sm hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors flex items-center justify-center"
          />
          <button
            type="button"
            onClick={addToCart}
            disabled={isLoading || isOutOfStock}
            aria-label={`Add ${product.name} to cart`}
            className="h-8 w-8 rounded-full bg-[var(--paper)]/90 backdrop-blur text-[var(--ink)] shadow-sm hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors disabled:opacity-50 flex items-center justify-center"
          >
            {addedToCart ? (
              <Check className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <ShoppingCart className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
        
        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-[var(--paper)]/40 backdrop-blur-[2px] flex items-center justify-center z-20">
            <span className="px-3 py-1.5 bg-[var(--paper)] text-[var(--ink)] text-[0.75rem] font-bold uppercase tracking-widest rounded-sm shadow-sm">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-col gap-1 px-1">
        <Link href={`/products/${product.id}`} className="group/title">
          <h3 className="t-product line-clamp-1 group-hover/title:text-[var(--signal-ink)] transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="t-meta text-[var(--ink-3)] line-clamp-1">
            {product.brand || (product.categories ? product.categories.name : "Accessories")}
          </p>
          
          {product.review_count && product.review_count > 0 ? (
            <div className="flex items-center gap-1 shrink-0" aria-label={`${product.avg_rating?.toFixed(1)} out of 5 stars`}>
              <Star className="h-3 w-3 fill-[var(--ink)] text-[var(--ink)]" />
              <span className="text-[0.6875rem] font-medium tabular-nums text-[var(--ink-2)]">
                {product.avg_rating?.toFixed(1)}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 mt-1.5">
          <span className="t-price">Rs. {product.price.toLocaleString()}</span>
          {product.original_price && product.original_price > product.price && (
            <span className="text-[0.75rem] text-[var(--ink-3)] line-through decoration-[var(--rule)]">
              Rs. {product.original_price.toLocaleString()}
            </span>
          )}
        </div>

        {!isOutOfStock && isLowStock && (
          <p className="text-[0.6875rem] font-medium text-[var(--signal-ink)] mt-1">
            Only {product.stock_quantity} left
          </p>
        )}
      </div>
    </div>
  )
}
