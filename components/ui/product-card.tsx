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
    <div className="group relative">
      {/* Image Area */}
      <div className="relative aspect-square overflow-hidden bg-muted rounded-lg border border-border">
        <Link href={`/products/${product.id}`} aria-label={`View ${product.name}`} className="block absolute inset-0">
          <Image
            src={product.image_url || "/placeholder.svg?height=300&width=300"}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover product-image-zoom"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {discountPercentage > 0 && (
            <Badge variant="destructive" className="text-[10px] px-1.5 py-0 font-medium">
              -{discountPercentage}%
            </Badge>
          )}
          {!discountPercentage && isNew && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium bg-foreground text-background">
              New
            </Badge>
          )}
          {product.is_featured && !discountPercentage && !isNew && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">
              Featured
            </Badge>
          )}
        </div>

        {/* Wishlist */}
        <WishlistButton
          productId={product.id}
          className="absolute top-2 right-2 h-7 w-7 bg-background/80 hover:bg-background rounded-md"
        />

        {/* Add to Cart — visible on hover */}
        <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
          <Button
            onClick={addToCart}
            disabled={isLoading || isOutOfStock}
            className="w-full h-9 text-xs font-medium"
            size="sm"
            aria-label={`Add ${product.name} to cart`}
          >
            {isOutOfStock ? (
              "Out of Stock"
            ) : addedToCart ? (
              <>
                <Check className="h-3.5 w-3.5 mr-1.5" />
                Added
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
                Add to Cart
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Product Info */}
      <div className="mt-2.5 space-y-1">
        <Link href={`/products/${product.id}`}>
          <h3 className="text-sm font-medium leading-snug line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center gap-2">
          {product.brand && (
            <p className="text-xs text-muted-foreground">{product.brand}</p>
          )}
          {product.categories && (
            <p className="text-xs text-muted-foreground">{product.categories.name}</p>
          )}
        </div>

        {product.review_count && product.review_count > 0 ? (
          <div className="flex items-center gap-1" role="img" aria-label={`${product.avg_rating?.toFixed(1)} out of 5 stars`}>
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="text-xs text-muted-foreground">
              {product.avg_rating?.toFixed(1)} ({product.review_count})
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-2 pt-0.5">
          <span className="text-sm font-bold">Rs. {product.price.toLocaleString()}</span>
          {product.original_price && product.original_price > product.price && (
            <span className="text-xs text-muted-foreground line-through">
              Rs. {product.original_price.toLocaleString()}
            </span>
          )}
        </div>

        {isOutOfStock && (
          <p className="text-xs text-destructive font-medium">Out of stock</p>
        )}
        {!isOutOfStock && isLowStock && (
          <p className="text-xs text-warning font-medium">Low stock</p>
        )}
      </div>
    </div>
  )
}
