import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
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
      .limit(6)

    if (!error && data) {
      const discounted = data.filter((p) => p.original_price && p.original_price > p.price)
      const ratings = await getProductRatings(supabase, discounted.map((p) => p.id))
      products = attachRatings(discounted, ratings)
    }
  } catch {
    // Supabase unavailable
  }

  if (products.length === 0) return null

  return (
    <section className="py-16 lg:py-24 border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-2">Current Offers</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              Deals & Discounts
            </h2>
          </div>
          <Link
            href="/products"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
          >
            <span>See all discounts</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Horizontal scrolling rail */}
        <div className="rail gap-4 lg:gap-6 pb-2 -mx-4 px-4 sm:-mx-0 sm:px-0">
          {products.map((product: Product) => (
            <div
              key={product.id}
              className="w-[calc(50vw-2rem)] sm:w-64 lg:w-72 shrink-0"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
