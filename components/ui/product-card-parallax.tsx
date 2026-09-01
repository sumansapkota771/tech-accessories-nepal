"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { WishlistButton } from "@/components/ui/wishlist-button"
import { ShoppingCart, Star, Check } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { Product } from "@/lib/types"
import { formatNPR } from "@/lib/currency"

interface ProductCardParallaxProps {
  product: Product
  className?: string
}

export function ProductCardParallax({ product, className }: ProductCardParallaxProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  // Parallax motion values
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const xSpring = useSpring(x, { stiffness: 300, damping: 30 })
  const ySpring = useSpring(y, { stiffness: 300, damping: 30 })

  const rotateX = useTransform(ySpring, [-0.5, 0.5], ["4deg", "-4deg"])
  const rotateY = useTransform(xSpring, [-0.5, 0.5], ["-4deg", "4deg"])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    x.set(mouseX / rect.width - 0.5)
    y.set(mouseY / rect.height - 0.5)
  }

  const handleMouseLeave = () => {
    x.set(0)
    y.set(0)
  }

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
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
      }}
      whileHover={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
      className={cn("group relative flex flex-col cursor-pointer", className)}
    >
      {/* Image Area with Parallax */}
      <motion.div
        className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--paper-sunk)] mb-4 rounded-lg border border-[var(--rule)]"
        style={{
          transformStyle: "preserve-3d",
          transform: "translateZ(20px)"
        }}
      >
        <Link href={`/products/${product.id}`} aria-label={`View ${product.name}`} className="block absolute inset-0">
          <motion.div
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="w-full h-full"
          >
            <Image
              src={product.image_url || "/placeholder.svg?height=500&width=400"}
              alt={product.name}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover"
            />
          </motion.div>
        </Link>

        {/* Badges with depth */}
        <motion.div
          className="absolute top-3 left-3 flex flex-col gap-1.5 z-10"
          style={{
            transformStyle: "preserve-3d",
            transform: "translateZ(40px)"
          }}
        >
          {discountPercentage > 0 && (
            <motion.span
              whileHover={{ scale: 1.1 }}
              className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--signal)] text-white shadow-lg"
            >
              -{discountPercentage}%
            </motion.span>
          )}
          {!discountPercentage && isNew && (
            <motion.span
              whileHover={{ scale: 1.1 }}
              className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--ink)] text-[var(--paper)] shadow-lg"
            >
              New
            </motion.span>
          )}
          {product.is_featured && !discountPercentage && !isNew && (
            <motion.span
              whileHover={{ scale: 1.1 }}
              className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--paper)] text-[var(--ink)] border border-[var(--rule)] shadow-lg"
            >
              Featured
            </motion.span>
          )}
        </motion.div>

        {/* Quick Actions with depth and animation */}
        <motion.div
          className="absolute top-3 right-3 flex flex-col gap-2 z-10"
          style={{
            transformStyle: "preserve-3d",
            transform: "translateZ(50px)"
          }}
          initial={{ opacity: 0, x: 20 }}
          whileHover={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.95 }}>
            <WishlistButton
              productId={product.id}
              className="h-8 w-8 rounded-full bg-[var(--paper)]/90 backdrop-blur text-[var(--ink)] shadow-lg hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors flex items-center justify-center"
            />
          </motion.div>
          <motion.button
            type="button"
            onClick={addToCart}
            disabled={isLoading || isOutOfStock}
            aria-label={`Add ${product.name} to cart`}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.95 }}
            className="h-8 w-8 rounded-full bg-[var(--paper)]/90 backdrop-blur text-[var(--ink)] shadow-lg hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors disabled:opacity-50 flex items-center justify-center"
          >
            {addedToCart ? (
              <Check className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <ShoppingCart className="h-4 w-4" strokeWidth={1.5} />
            )}
          </motion.button>
        </motion.div>

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-[var(--paper)]/40 backdrop-blur-[2px] flex items-center justify-center z-20">
            <span className="px-3 py-1.5 bg-[var(--paper)] text-[var(--ink)] text-[0.75rem] font-bold uppercase tracking-widest rounded-sm shadow-lg">
              Sold Out
            </span>
          </div>
        )}
      </motion.div>

      {/* Product Info with depth */}
      <motion.div
        className="flex flex-col gap-1 px-1"
        style={{
          transformStyle: "preserve-3d",
          transform: "translateZ(30px)"
        }}
      >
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
          <span className="t-price">{formatNPR(product.price)}</span>
          {product.original_price && product.original_price > product.price && (
            <span className="text-[0.75rem] text-[var(--ink-3)] line-through decoration-[var(--rule)]">
              {formatNPR(product.original_price)}
            </span>
          )}
        </div>

        {!isOutOfStock && isLowStock && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[0.6875rem] font-medium text-[var(--signal-ink)] mt-1"
          >
            Only {product.stock_quantity} left
          </motion.p>
        )}
      </motion.div>
    </motion.div>
  )
}
