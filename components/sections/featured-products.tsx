import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { ScrollReveal } from "@/components/ui/scroll-reveal"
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
    <section className="py-16 lg:py-24 border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-2">Featured</p>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                Handpicked Products
              </h2>
            </div>
            <Link
              href="/featured"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
            >
              <span>View all featured</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
          {products.map((product: Product, idx) => (
            <ScrollReveal key={product.id} delay={Math.min(idx, 7) * 50}>
              <ProductCard product={product} />
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
