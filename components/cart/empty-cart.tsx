import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ShoppingBag, ArrowRight, Package, Sparkles } from "lucide-react"

export function EmptyCart() {
  const suggestions = [
    { label: "New Arrivals", href: "/products?sort=newest", icon: Sparkles },
    { label: "Featured Items", href: "/featured", icon: Package },
    { label: "All Categories", href: "/categories", icon: ShoppingBag },
  ]

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="max-w-md mx-auto text-center px-6 py-12">
        {/* Icon */}
        <div className="mb-8 inline-flex items-center justify-center w-20 h-20 rounded-full bg-[var(--paper-sunk)] border-2 border-[var(--rule)] relative">
          <ShoppingBag className="h-8 w-8 text-[var(--ink-3)]" strokeWidth={1.5} />
          <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-[var(--paper)] border-2 border-[var(--rule)] flex items-center justify-center">
            <span className="text-[0.75rem] font-bold text-[var(--ink-3)]">0</span>
          </div>
        </div>

        {/* Heading */}
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-[-0.02em] mb-3">
          Your cart is empty
        </h2>

        <p className="text-[0.9375rem] text-[var(--ink-2)] leading-relaxed mb-8 max-w-sm mx-auto">
          Looks like you haven't added any items yet. Start exploring our collection of premium tech accessories.
        </p>

        {/* Primary CTA */}
        <Button
          asChild
          size="lg"
          variant="signal"
          className="mb-8 shadow-sm hover:shadow-md transition-all hover:scale-[1.02] active:scale-100"
        >
          <Link href="/products" className="inline-flex items-center gap-2">
            Start Shopping
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </Button>

        {/* Quick suggestions */}
        <div className="space-y-3">
          <p className="text-[0.6875rem] uppercase tracking-[0.1em] font-bold text-[var(--ink-3)] mb-4">
            Quick Browse
          </p>
          <div className="grid grid-cols-1 gap-2">
            {suggestions.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between px-4 py-3 border border-[var(--rule)] rounded-sm hover:border-[var(--rule-strong)] hover:bg-[var(--paper-sunk)] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-sm bg-[var(--paper-sunk)] group-hover:bg-[var(--paper)] border border-[var(--rule)] flex items-center justify-center transition-colors">
                      <Icon className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] transition-colors" strokeWidth={1.5} />
                    </div>
                    <span className="text-[0.875rem] font-medium text-[var(--ink-2)] group-hover:text-[var(--ink)] transition-colors">
                      {item.label}
                    </span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] group-hover:translate-x-1 transition-all" strokeWidth={1.5} />
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
