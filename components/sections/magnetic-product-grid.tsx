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
  label = "Featured",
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="space-y-2">
            <p className="text-[0.6875rem] font-bold text-[var(--signal-ink)] uppercase tracking-[0.12em]">{label}</p>
            <h2 className="font-display text-[clamp(1.75rem,4vw,2.75rem)] font-bold tracking-[-0.03em] text-[var(--ink)] leading-[1.05]">{title}</h2>
          </div>
          <Link
            href={viewAllHref}
            className="group inline-flex items-center gap-2 px-4 py-2 border border-[var(--rule-strong)] hover:border-[var(--ink)] rounded-sm text-[0.8125rem] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-all duration-300 shrink-0 hover:bg-[var(--paper-sunk)]"
          >
            {viewAllLabel}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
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
              <ProductCard product={product} className="!rounded-none h-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
