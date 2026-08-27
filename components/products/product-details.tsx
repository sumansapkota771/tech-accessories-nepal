"use client"

import { useMemo, useState, useRef } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { ShoppingCart, Star, Truck, Shield, RotateCcw, Store, CheckCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { ProductReviews } from "@/components/products/product-reviews"
import { WishlistButton } from "@/components/ui/wishlist-button"
import type { Product, Review } from "@/lib/types"

interface ProductDetailsProps {
  product: Product
  reviews: (Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]
  canReview: boolean
  hasExistingReview: boolean
  isLoggedIn: boolean
  currentUserId?: string
}

const DESCRIPTION_TRUNCATE_LENGTH = 280

export function ProductDetails({ product, reviews, canReview, hasExistingReview, isLoggedIn, currentUserId }: ProductDetailsProps) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 })
  const [isZooming, setIsZooming] = useState(false)
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  const supabase = createClient()

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [product.image_url || "/placeholder.svg?height=600&width=600"]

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

      const { data: existingItem } = await supabase
        .from("cart_items")
        .select("id, quantity")
        .eq("user_id", user.id)
        .eq("product_id", product.id)
        .single()

      if (existingItem) {
        const { error } = await supabase
          .from("cart_items")
          .update({ quantity: existingItem.quantity + quantity })
          .eq("id", existingItem.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            product_id: product.id,
            quantity: quantity,
          })
        if (error) throw error
      }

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
      <div className="container mx-auto px-4 py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav className="text-xs text-muted-foreground mb-6 flex items-center gap-1.5" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <span>/</span>
          {product.categories && (
            <>
              <Link href={`/categories/${product.categories.id}`} className="hover:text-foreground transition-colors">
                {product.categories.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-foreground truncate">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Product Images */}
          <div className="space-y-3">
            <div
              ref={imageContainerRef}
              className="relative aspect-square rounded-lg overflow-hidden bg-muted border border-border cursor-crosshair"
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsZooming(true)}
              onMouseLeave={() => setIsZooming(false)}
            >
              <Image
                src={images[selectedImage] || "/placeholder.svg"}
                alt={product.name}
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover transition-transform duration-200"
                style={
                  isZooming
                    ? {
                        transform: "scale(1.8)",
                        transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                      }
                    : undefined
                }
              />
              {discountPercentage > 0 && (
                <Badge variant="destructive" className="absolute top-3 left-3 text-xs px-2 py-0.5 font-medium">
                  -{discountPercentage}%
                </Badge>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border-2 shrink-0 transition-colors ${
                      selectedImage === index ? "border-foreground" : "border-transparent hover:border-border"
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

          {/* Product Info */}
          <div className="space-y-5">
            {/* Category & Brand */}
            <div className="space-y-1">
              {product.categories && (
                <Link
                  href={`/categories/${product.categories.id}`}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {product.categories.name}
                </Link>
              )}
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight leading-tight">{product.name}</h1>

              <div className="flex items-center gap-2 mt-1">
                {product.brand && (
                  <span className="text-sm text-muted-foreground">{product.brand}</span>
                )}
                {product.condition && product.condition !== "new" && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
                    {product.condition}
                  </Badge>
                )}
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              {reviewCount > 0 ? (
                <>
                  <div className="flex items-center" role="img" aria-label={`${avgRating.toFixed(1)} out of 5 stars`}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < Math.round(avgRating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {avgRating.toFixed(1)} · {reviewCount} review{reviewCount !== 1 ? "s" : ""}
                  </span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">No reviews yet</span>
              )}
            </div>

            {/* Vendor */}
            {product.vendors && (
              <Link
                href={`/store/${product.vendors.slug}`}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Sold by <span className="font-medium">{product.vendors.store_name}</span></span>
              </Link>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl lg:text-3xl font-bold">Rs. {product.price.toLocaleString()}</span>
              {product.original_price && product.original_price > product.price && (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    Rs. {product.original_price.toLocaleString()}
                  </span>
                  <Badge variant="destructive" className="text-xs px-1.5 py-0">
                    Save {discountPercentage}%
                  </Badge>
                </>
              )}
            </div>

            {/* Description */}
            {description && (
              <div>
                <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">{displayedDescription}</p>
                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setDescriptionExpanded((v) => !v)}
                    className="text-xs text-primary hover:underline mt-1 font-medium"
                  >
                    {descriptionExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            )}

            <Separator />

            {/* Quantity + Stock */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor="quantity" className="text-sm font-medium">
                  Qty
                </label>
                <select
                  id="quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(Number.parseInt(e.target.value))}
                  className="border border-border rounded-md px-2.5 py-1.5 text-sm bg-background"
                >
                  {[...Array(Math.min(10, product.stock_quantity))].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-sm">
                {product.stock_quantity > 0 ? (
                  <span className="text-muted-foreground">{product.stock_quantity} in stock</span>
                ) : (
                  <span className="text-destructive font-medium">Out of stock</span>
                )}
              </span>
            </div>

            {/* Add to Cart */}
            <div className="flex gap-3">
              <Button
                onClick={addToCart}
                disabled={isLoading || product.stock_quantity === 0}
                className="flex-1 h-11"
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
              <WishlistButton productId={product.id} variant="outline" size="lg" className="h-11 w-11" />
            </div>

            {/* Delivery & Info Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-start gap-2.5 text-sm p-3 rounded-md bg-muted/60 border border-border/50">
                <Truck className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-xs block">Delivery</span>
                  <span className="text-xs text-muted-foreground leading-relaxed">
                    Kathmandu: 1-2 days
                    <br />
                    Outside Valley: 2-5 days
                  </span>
                </div>
              </div>
              {product.warranty && (
                <div className="flex items-start gap-2.5 text-sm p-3 rounded-md bg-muted/60 border border-border/50">
                  <Shield className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium text-xs block">Warranty</span>
                    <span className="text-xs text-muted-foreground leading-relaxed">{product.warranty}</span>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5 text-sm p-3 rounded-md bg-muted/60 border border-border/50">
                <RotateCcw className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-xs block">Returns</span>
                  <span className="text-xs text-muted-foreground leading-relaxed">7-day return policy</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-sm p-3 rounded-md bg-muted/60 border border-border/50">
                <CheckCircle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-xs block">Condition</span>
                  <span className="text-xs text-muted-foreground leading-relaxed capitalize">{product.condition || "New"}</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium">Payment:</span>
              <span>COD</span>
              <span className="text-border">|</span>
              <span>eSewa</span>
              <span className="text-border">|</span>
              <span>Khalti</span>
              <span className="text-border">|</span>
              <span>Bank Transfer</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-12 lg:mt-16">
          <Tabs defaultValue="specifications" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-auto">
              <TabsTrigger value="specifications" className="text-xs sm:text-sm">Specifications</TabsTrigger>
              <TabsTrigger value="reviews" className="text-xs sm:text-sm">
                Reviews {reviewCount > 0 ? `(${reviewCount})` : ""}
              </TabsTrigger>
              <TabsTrigger value="shipping" className="text-xs sm:text-sm">Shipping</TabsTrigger>
            </TabsList>

            <TabsContent value="specifications" className="mt-6">
              <Card>
                <CardContent className="p-6">
                  {product.specifications ? (
                    <div>
                      {Object.entries(product.specifications).map(([key, value], i) => (
                        <div
                          key={key}
                          className={`flex justify-between py-2.5 text-sm ${
                            i < Object.entries(product.specifications!).length - 1 ? "border-b" : ""
                          }`}
                        >
                          <span className="font-medium capitalize">{key.replace(/_/g, " ")}</span>
                          <span className="text-muted-foreground">
                            {Array.isArray(value) ? value.join(", ") : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No specifications available.</p>
                  )}

                  {product.sku && (
                    <div className="mt-4 pt-4 border-t">
                      <span className="text-xs text-muted-foreground">SKU: {product.sku}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reviews" className="mt-6">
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

            <TabsContent value="shipping" className="mt-6">
              <Card>
                <CardContent className="p-6 space-y-5">
                  <div>
                    <h3 className="font-semibold text-sm mb-2">Shipping Information</h3>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Kathmandu Valley: 1-2 business days
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Outside Valley: 2-5 business days
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Free shipping on orders above Rs. 5,000
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Order tracking available after shipment
                      </li>
                    </ul>
                  </div>
                  <Separator />
                  <div>
                    <h3 className="font-semibold text-sm mb-2">Payment Methods</h3>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Cash on Delivery (COD)
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        eSewa digital wallet
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Khalti digital wallet
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Bank transfer
                      </li>
                    </ul>
                  </div>
                  <Separator />
                  <div>
                    <h3 className="font-semibold text-sm mb-2">Returns & Exchanges</h3>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        7-day return policy
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Items must be in original condition with tags
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Free returns for defective or wrong products
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-foreground shrink-0 mt-2" />
                        Refund processed within 3-5 business days
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Mobile Sticky Add to Cart */}
      {product.stock_quantity > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t p-3 lg:hidden safe-area-bottom">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold">Rs. {product.price.toLocaleString()}</p>
              {product.original_price && product.original_price > product.price && (
                <p className="text-xs text-muted-foreground line-through">
                  Rs. {product.original_price.toLocaleString()}
                </p>
              )}
            </div>
            <Button onClick={addToCart} disabled={isLoading} size="lg" className="px-6">
              <ShoppingCart className="h-4 w-4 mr-2" />
              {addedToCart ? "Added" : "Add to Cart"}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
