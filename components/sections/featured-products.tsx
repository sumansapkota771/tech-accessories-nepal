import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Product } from "@/lib/types"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"

export async function FeaturedProducts() {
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
      .eq("is_featured", true)
      .eq("is_active", true)
      .limit(8)

    if (!error && data) {
      const ratings = await getProductRatings(supabase, data.map((p) => p.id))
      products = attachRatings(data, ratings)
    }
  } catch {
    // Supabase unavailable
  }

  if (products.length === 0) return null

  return (
    <section className="py-14 lg:py-20">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-1.5">Curated</p>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Featured Products</h2>
          </div>
          <Link
            href="/featured"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:flex items-center gap-1"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {products.map((product: Product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-6 text-center sm:hidden">
          <Link href="/featured" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1">
            View all featured <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
