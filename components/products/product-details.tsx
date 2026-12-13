"use client"

import { useMemo, useState, useRef } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { ShoppingCart, Star, Truck, Shield, RotateCcw, Store, CheckCircle, ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { formatNPR } from "@/lib/currency"
import { ProductReviews } from "@/components/products/product-reviews"
import { WishlistButton } from "@/components/ui/wishlist-button"
import { track } from "@/lib/analytics"
import { notifyCartChanged } from "@/lib/cart-events"
import { ProductVariantSelector } from "@/components/products/product-variant-selector"
import type { Product, Review } from "@/lib/types"

interface ProductDetailsProps {
  product: Product
  reviews: (Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]
  canReview: boolean
  hasExistingReview: boolean
  isLoggedIn: boolean
  currentUserId?: string
}

const DESCRIPTION_TRUNCATE_LENGTH = 320

export function ProductDetails({ product, reviews, canReview, hasExistingReview, isLoggedIn, currentUserId }: ProductDetailsProps) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 })
  const [isZooming, setIsZooming] = useState(false)
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({})
  const [variantImageUrl, setVariantImageUrl] = useState<string | null>(null)
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  const supabase = createClient()

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [product.image_url || "/placeholder.svg?height=800&width=800"]

  // Use variant image if available, otherwise use default images
  const displayImageUrl = variantImageUrl || images[selectedImage]

  const discountPercentage = product.original_price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : 0

  const { avgRating, reviewCount } = useMemo(() => {
    if (reviews.length === 0) return { avgRating: 0, reviewCount: 0 }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
    return { avgRating: sum / reviews.length, reviewCount: reviews.length }
  }, [reviews])

  const description = product.description || ""
  const isLongDescription = description.length > DESCRIPTION_TRUNCATE_LENGTH
  const displayedDescription =
    isLongDescription && !descriptionExpanded ? `${description.slice(0, DESCRIPTION_TRUNCATE_LENGTH).trim()}...` : description

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return
    const rect = imageContainerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setZoomPosition({ x, y })
  }

  const addToCart = async () => {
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

      // Check if product has variants and validate selections
      if (product.variants && product.variants.length > 0) {
        const hasAllSelections = product.variants.every(v =>
          v.options.length === 0 || variantSelections[v.name]
        )
        if (!hasAllSelections) {
          toast({
            title: "Select all options",
            description: "Please select all product variants before adding to cart.",
            variant: "destructive",
          })
          setIsLoading(false)
          return
        }
      }

      const variantSelectionsToSave = product.variants && product.variants.length > 0
        ? variantSelections
        : null

      // Check for existing item with same variants
      const { data: existingItems } = await supabase
        .from("cart_items")
        .select("id, quantity, variant_selections")
        .eq("user_id", user.id)
        .eq("product_id", product.id)

      const matchingItem = existingItems?.find(
        (item: { id: string; quantity: number; variant_selections: Record<string, string> | null }) =>
          JSON.stringify(item.variant_selections || {}) === JSON.stringify(variantSelectionsToSave || {}),
      )

      if (matchingItem) {
        const { error } = await supabase
          .from("cart_items")
          .update({ quantity: matchingItem.quantity + quantity })
          .eq("id", matchingItem.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            product_id: product.id,
            quantity: quantity,
            variant_selections: variantSelectionsToSave,
          })
        if (error) throw error
      }

      notifyCartChanged()
      track("add_to_cart", { currency: "NPR", value: product.price * quantity, items: [{ item_id: product.id, item_name: product.name, quantity }] })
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

  return (
    <>
      <div className="shell pt-10 lg:pt-16 pb-28 md:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-16 items-start">
          {/* Left Column: Product Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div
              ref={imageContainerRef}
              className="relative aspect-[4/5] sm:aspect-square w-full rounded-xl overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)] cursor-zoom-in group"
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsZooming(true)}
              onMouseLeave={() => setIsZooming(false)}
            >
              <Image
                src={images[selectedImage] || "/placeholder.svg"}
                alt={product.name}
                fill
                priority
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="object-cover transition-all duration-300"
                style={
                  isZooming
                    ? {
                        transform: "scale(2)",
                        transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                      }
                    : undefined
                }
              />
              {discountPercentage > 0 && (
                <div className="absolute top-4 left-4 z-10">
                  <span className="px-2.5 py-1.5 bg-[var(--signal)] text-white text-[0.6875rem] font-bold uppercase tracking-[0.08em] rounded-sm shadow-md">
                    -{discountPercentage}% OFF
                  </span>
                </div>
              )}
              {isZooming && (
                <div className="absolute bottom-4 right-4 hidden sm:block px-3 py-1.5 bg-[var(--paper)]/90 backdrop-blur-sm border border-[var(--rule)] rounded-sm text-[0.6875rem] text-[var(--ink-2)] font-medium">
                  Hover to zoom
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`relative w-20 h-20 rounded-sm overflow-hidden border-2 shrink-0 transition-all bg-[var(--paper-sunk)] ${
                      selectedImage === index
                        ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/20 scale-105"
                        : "border-[var(--rule)] opacity-70 hover:opacity-100 hover:border-[var(--rule-strong)] hover:scale-105"
                    }`}
                  >
                    <Image
                      src={image || "/placeholder.svg"}
                      alt={`${product.name} ${index + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Sticky Product Purchase Details */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            {/* Category, Brand, & Vendor */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                {product.categories && (
                  <Link
                    href={`/categories/${product.categories.id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--brand-blue-wash)] border border-transparent hover:border-[var(--brand-blue)] text-[0.75rem] font-semibold text-[var(--brand-blue-ink)] transition-colors"
                  >
                    {product.categories.name}
                  </Link>
                )}
                {product.brand && (
                  <span className="text-[0.6875rem] text-[var(--ink-3)] uppercase tracking-[0.08em] font-bold">
                    {product.brand}
                  </span>
                )}
              </div>

              <h1 className="font-display text-[clamp(1.75rem,4vw,2.5rem)] font-bold tracking-[-0.03em] text-[var(--ink)] leading-[1.05]">
                {product.name}
              </h1>

              {/* Rating Strip */}
              <div className="flex items-center gap-3 pt-1">
                {reviewCount > 0 ? (
                  <div className="flex items-center gap-1.5" role="img" aria-label={`${avgRating.toFixed(1)} out of 5 stars`}>
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < Math.round(avgRating) ? "fill-[var(--ink)] text-[var(--ink)]" : "text-[var(--rule-strong)]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="t-meta font-medium text-[var(--ink)]">
                      {avgRating.toFixed(1)} ({reviewCount} reviews)
                    </span>
                  </div>
                ) : (
                  <span className="t-meta text-[var(--ink-3)]">No community reviews yet</span>
                )}

                {product.vendors && (
                  <>
                    <span className="text-[var(--rule-strong)]">·</span>
                    <Link
                      href={`/store/${product.vendors.slug}`}
                      className="t-meta text-[var(--ink-2)] hover:text-[var(--ink)] inline-flex items-center gap-1"
                    >
                      <Store className="h-3.5 w-3.5" />
                      <span>{product.vendors.store_name}</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Price Area */}
            <div className="p-5 sm:p-6 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-3">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-[clamp(2rem,5vw,3rem)] font-bold text-[var(--ink)] tracking-tight">
                  {formatNPR(product.price)}
                </span>
                {product.original_price && product.original_price > product.price && (
                  <span className="text-lg text-[var(--ink-3)] line-through">
                    {formatNPR(product.original_price)}
                  </span>
                )}
              </div>
              <p className="text-[0.8125rem] text-[var(--ink-2)] leading-relaxed">
                Inclusive of all taxes. Free express shipping on orders over Rs. 5,000.
              </p>
            </div>

            {/* Description Excerpt */}
            {description && (
              <div className="space-y-2">
                <p className="t-body text-sm leading-relaxed text-[var(--ink-2)] whitespace-pre-line">
                  {displayedDescription}
                </p>
                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setDescriptionExpanded((v) => !v)}
                    className="t-meta text-[var(--signal-ink)] hover:underline font-semibold"
                  >
                    {descriptionExpanded ? "Show concise overview" : "Read full description"}
                  </button>
                )}
              </div>
            )}

            <div className="h-px bg-[var(--rule)]" />

            {/* Product Variants Selector */}
            {product.variants && product.variants.length > 0 && (
              <>
                <ProductVariantSelector
                  variants={product.variants}
                  onSelectionChange={setVariantSelections}
                  onImageChange={setVariantImageUrl}
                />
                <div className="h-px bg-[var(--rule)]" />
              </>
            )}

            {/* Quantity Selector & Stock Status */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <label htmlFor="quantity" className="t-label text-[var(--ink)]">
                  Quantity
                </label>
                <select
                  id="quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(Number.parseInt(e.target.value))}
                  className="border border-[var(--rule)] rounded-sm px-3 py-1.5 text-sm bg-[var(--paper)] font-medium text-[var(--ink)]"
                >
                  {[...Array(Math.min(10, product.stock_quantity || 1))].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <div className="t-meta">
                {product.stock_quantity > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-[var(--brand-green)] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[var(--brand-green)]" />
                    {product.stock_quantity} available in stock
                  </span>
                ) : (
                  <span className="text-[var(--critical)] font-semibold">Currently Out of Stock</span>
                )}
              </div>
            </div>

            {/* Purchase CTA buttons */}
            <div className="flex gap-3 pt-2">
              <Button
                onClick={addToCart}
                disabled={isLoading || product.stock_quantity === 0}
                variant="signal"
                className="flex-1 h-12 text-sm font-semibold tracking-wide shadow-sm hover:shadow-md transition-all hover:scale-[1.01] active:scale-100"
                size="lg"
              >
                {product.stock_quantity === 0 ? (
                  "Out of Stock"
                ) : addedToCart ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Add to Cart
                  </>
                )}
              </Button>
              <WishlistButton
                productId={product.id}
                variant="outline"
                className="h-12 w-12 rounded-sm border-[var(--rule)] hover:border-[var(--signal)] hover:bg-[var(--signal-wash)] transition-all"
              />
            </div>

            {/* Delivery & Trust Matrix */}
            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className="p-4 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-1.5 hover:border-[var(--rule-strong)] transition-colors">
                <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                  <Truck className="h-4 w-4 text-[var(--brand-blue-ink)]" strokeWidth={2} />
                  <span>Delivery</span>
                </div>
                <p className="text-[0.75rem] text-[var(--ink-2)] leading-snug">
                  Kathmandu: 1-2 Days<br />Nationwide: 2-4 Days
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-1.5 hover:border-[var(--rule-strong)] transition-colors">
                <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                  <Shield className="h-4 w-4 text-[var(--brand-green)]" strokeWidth={2} />
                  <span>Warranty</span>
                </div>
                <p className="text-[0.75rem] text-[var(--ink-2)] leading-snug">
                  {product.warranty || "Official 6-month warranty"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-1.5 hover:border-[var(--rule-strong)] transition-colors">
                <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                  <RotateCcw className="h-4 w-4 text-[var(--ink)]" strokeWidth={2} />
                  <span>Returns</span>
                </div>
                <p className="text-[0.75rem] text-[var(--ink-2)] leading-snug">
                  7-Day return window
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-1.5 hover:border-[var(--rule-strong)] transition-colors">
                <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                  <CheckCircle className="h-4 w-4 text-[var(--ink)]" strokeWidth={2} />
                  <span>Authentic</span>
                </div>
                <p className="text-[0.75rem] text-[var(--ink-2)] leading-snug">
                  100% Certified genuine
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Tabs: Specifications, Reviews, Shipping */}
        <div className="mt-12 lg:mt-28 pt-12 lg:pt-16 border-t border-[var(--rule)]">
          <Tabs defaultValue="specifications" className="w-full">
            <TabsList className="flex border-b border-[var(--rule)] bg-transparent p-0 gap-6 lg:gap-10 h-auto mb-8">
              <TabsTrigger
                value="specifications"
                className="pb-4 text-[0.875rem] font-semibold rounded-none border-b-2 border-transparent data-[state=active]:border-[var(--signal)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--ink)] text-[var(--ink-3)] hover:text-[var(--ink-2)] transition-colors"
              >
                Specifications
              </TabsTrigger>
              <TabsTrigger
                value="reviews"
                className="pb-4 text-[0.875rem] font-semibold rounded-none border-b-2 border-transparent data-[state=active]:border-[var(--signal)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--ink)] text-[var(--ink-3)] hover:text-[var(--ink-2)] transition-colors"
              >
                Reviews {reviewCount > 0 ? `(${reviewCount})` : ""}
              </TabsTrigger>
              <TabsTrigger
                value="shipping"
                className="pb-4 text-[0.875rem] font-semibold rounded-none border-b-2 border-transparent data-[state=active]:border-[var(--signal)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--ink)] text-[var(--ink-3)] hover:text-[var(--ink-2)] transition-colors"
              >
                Delivery
              </TabsTrigger>
            </TabsList>

            <TabsContent value="specifications" className="mt-8">
              <div className="p-8 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)]">
                {product.specifications && Object.keys(product.specifications).length > 0 ? (
                  <div className="divide-y divide-[var(--rule)]">
                    {Object.entries(product.specifications).map(([key, value]) => (
                      <div key={key} className="grid grid-cols-1 sm:grid-cols-3 py-3.5 text-sm">
                        <span className="font-semibold text-[var(--ink)] capitalize">
                          {key.replace(/_/g, " ")}
                        </span>
                        <span className="sm:col-span-2 text-[var(--ink-2)]">
                          {Array.isArray(value) ? value.join(", ") : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="t-body text-sm text-[var(--ink-3)]">
                    No technical specifications provided for this product.
                  </p>
                )}

                {product.sku && (
                  <div className="mt-6 pt-4 border-t border-[var(--rule)] t-meta text-[var(--ink-3)]">
                    SKU Identifier: <span className="font-mono text-[var(--ink)]">{product.sku}</span>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="mt-8">
              <ProductReviews
                productId={product.id}
                reviews={reviews}
                avgRating={avgRating}
                reviewCount={reviewCount}
                canReview={canReview}
                hasExistingReview={hasExistingReview}
                isLoggedIn={isLoggedIn}
                currentUserId={currentUserId}
              />
            </TabsContent>

            <TabsContent value="shipping" className="mt-8">
              <div className="p-8 rounded-xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-8">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--ink)] mb-3">Fulfillment Timeline</h3>
                  <p className="t-body text-sm text-[var(--ink-2)] leading-relaxed mb-3">
                    Orders inside Kathmandu Valley are processed for same-day or next-day delivery via our courier network.
                    Outside valley shipments are dispatched via tracked courier partners within 24 hours.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 bg-[var(--paper)] border border-[var(--rule)] rounded-sm">
                      <span className="font-bold text-sm block mb-1">Kathmandu Valley</span>
                      <span className="t-meta text-[var(--ink-2)]">Rs. 100 standard rate · Free above Rs. 5,000</span>
                    </div>
                    <div className="p-4 bg-[var(--paper)] border border-[var(--rule)] rounded-sm">
                      <span className="font-bold text-sm block mb-1">Nationwide (All Major Districts)</span>
                      <span className="t-meta text-[var(--ink-2)]">Rs. 150 standard rate · 2-4 business days</span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-[var(--rule)]" />

                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--ink)] mb-3">Warranty & Return Protocol</h3>
                  <p className="t-body text-sm text-[var(--ink-2)] leading-relaxed">
                    All products are guaranteed 100% genuine. If your accessory experiences any manufacturing defect within 7 days of delivery, we provide an immediate exchange or full refund with free return collection.
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Mobile Sticky Add-to-Cart Bar — raised above the mobile bottom nav */}
      {product.stock_quantity > 0 && (
        <div className="fixed bottom-[4.5rem] md:bottom-0 left-0 right-0 z-40 bg-[var(--paper)]/95 backdrop-blur border-t border-[var(--rule)] p-4 lg:hidden safe-area-bottom">
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-display text-lg font-bold text-[var(--ink)]">{formatNPR(product.price)}</p>
              {product.original_price && product.original_price > product.price && (
                <p className="text-xs text-[var(--ink-3)] line-through">
                  {formatNPR(product.original_price)}
                </p>
              )}
            </div>
            <Button
              onClick={addToCart}
              disabled={isLoading}
              variant="signal"
              size="lg"
              className="flex-1 sm:flex-none h-11 px-6 font-semibold"
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              {addedToCart ? "Added" : "Add to Cart"}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
