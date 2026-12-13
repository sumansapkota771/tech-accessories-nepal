import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Product } from "@/lib/types"

interface ProductGridSectionProps {
  products: Product[]
  title?: string
  label?: string
  viewAllHref?: string
  viewAllLabel?: string
  cardCount?: number
}

export function MagneticProductGrid({
  products,
  title = "Featured Products",
  label,
  viewAllHref = "/featured",
  viewAllLabel = "View all",
  cardCount = 4,
}: ProductGridSectionProps) {
  if (!products || products.length === 0) return null

  const shown = products.slice(0, cardCount)

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band">
        {/* Section header with improved hierarchy */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            {label && label !== title && <p className="text-sm font-semibold text-[var(--brand-blue-ink)]">{label}</p>}
            <h2 className="t-heading text-[var(--ink)]">{title}</h2>
          </div>
          <Link href={viewAllHref} className="link-more">
            {viewAllLabel}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {/* Equal 4-card grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-4">
          {shown.map((product, idx) => (
            <div
              key={product.id}
              data-reveal
              style={{ "--reveal-delay": `${idx * 60}ms` } as React.CSSProperties}
            >
              <ProductCard product={product} className="h-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
