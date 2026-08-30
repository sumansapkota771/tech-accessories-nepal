import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Product } from "@/lib/types"

interface NewArrivalsProps {
  products: Product[]
  title?: string
}

/**
 * New Arrivals section — same visual rhythm as the Featured section, different label.
 * Previously "ParallaxProductShowcase" with three staggered columns and animated blobs.
 * Now: a clean 4-col grid that matches the Featured section above it.
 */
export function ParallaxProductShowcase({
  products,
  title = "New Arrivals",
}: NewArrivalsProps) {
  if (!products || products.length === 0) return null

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell band">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="t-label text-[var(--ink-3)] uppercase tracking-widest mb-2">Just landed</p>
            <h2 className="t-heading text-[var(--ink)]">{title}</h2>
          </div>
          <Link
            href="/products?sort=newest"
            className="group inline-flex items-center gap-1.5 t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
          >
            View all new arrivals
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
