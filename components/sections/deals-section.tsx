import { ProductCard } from "@/components/ui/product-card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ArrowRight, Tag } from "lucide-react"
import type { Product } from "@/lib/types"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"

export async function DealsSection() {
  let products: Product[] = []

  try {
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        categories ( id, name )
      `)
      .eq("is_active", true)
      .eq("is_deleted", false)
      .not("original_price", "is", null)
      .order("created_at", { ascending: false })
      .limit(4)

    if (!error && data) {
      const discounted = data.filter((p) => p.original_price && p.original_price > p.price)
      const ratings = await getProductRatings(supabase, discounted.map((p) => p.id))
      products = attachRatings(discounted, ratings)
    }
  } catch {
    // Supabase unavailable
  }

  if (products.length === 0) return null

  const maxDiscount = Math.max(
    ...products.map((p) =>
      p.original_price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0
    )
  )

  return (
    <section className="py-14 lg:py-20 bg-muted/40">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Tag className="h-3.5 w-3.5 text-destructive" />
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Limited Time</p>
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Deals & Offers</h2>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <Badge variant="destructive" className="text-xs px-2.5 py-1">
              Up to {maxDiscount}% off
            </Badge>
            <Link
              href="/products"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            >
              All products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {products.map((product: Product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
