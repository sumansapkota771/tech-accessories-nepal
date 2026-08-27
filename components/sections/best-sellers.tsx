import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { Product } from "@/lib/types"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"

export async function BestSellers() {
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
      .order("review_count", { ascending: false })
      .limit(6)

    if (!error && data) {
      const ratings = await getProductRatings(supabase, data.map((p) => p.id))
      products = attachRatings(data, ratings)
    }
  } catch {
    // Supabase unavailable
  }

  if (products.length === 0) return null

  return (
    <section className="py-16 lg:py-24 border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-2">Customer Picks</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              Most Popular
            </h2>
          </div>
          <Link
            href="/products?sort=popular"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
          >
            <span>View all top-rated</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Horizontal scrolling rail */}
        <div className="rail gap-4 lg:gap-6 pb-2 -mx-4 px-4 sm:-mx-0 sm:px-0">
          {products.map((product: Product, idx) => (
            <div
              key={product.id}
              className="w-[calc(50vw-2rem)] sm:w-56 lg:w-64 shrink-0 relative"
            >
              {/* Rank number */}
              <span className="absolute -top-1 -left-1 z-10 font-display text-[2rem] font-bold leading-none text-[var(--rule-strong)] select-none pointer-events-none tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="pt-6">
                <ProductCard product={product} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
