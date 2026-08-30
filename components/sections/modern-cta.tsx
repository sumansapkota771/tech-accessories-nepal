import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ModernCTAProps {
  badge?: string
  title?: string
  description?: string
  primaryCtaText?: string
  primaryCtaUrl?: string
  secondaryCtaText?: string
  secondaryCtaUrl?: string
  trustPoints?: string[]
}

const DEFAULT_TRUST_POINTS = [
  "Free delivery over Rs. 5,000",
  "Cash on delivery, all 77 districts",
  "Manufacturer warranty on every order",
]

export function ModernCTA({
  title,
  description,
  primaryCtaText,
  primaryCtaUrl,
  secondaryCtaText,
  secondaryCtaUrl,
  trustPoints,
}: ModernCTAProps) {
  const resolvedTitle = title || "Ready to upgrade your setup?"
  const resolvedDesc = description || "Browse chargers, cables, audio gear and more — shipped from Kathmandu to your door."
  const resolvedPrimaryText = primaryCtaText || "Shop All Products"
  const resolvedPrimaryUrl = primaryCtaUrl || "/products"
  const resolvedSecondaryText = secondaryCtaText || "Browse Categories"
  const resolvedSecondaryUrl = secondaryCtaUrl || "/categories"
  const points = trustPoints && trustPoints.length > 0 ? trustPoints : DEFAULT_TRUST_POINTS

  return (
    <section className="relative bg-[var(--ink)] border-t border-[var(--ink)] overflow-hidden">
      {/* Subtle background pattern for depth */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(255 255 255 / 1) 1px, transparent 0)',
        backgroundSize: '32px 32px'
      }} />

      <div className="shell py-24 lg:py-32 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">

          {/* Left — headline with enhanced typography */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-[var(--paper)] text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-[-0.035em] leading-[1.02]">
              {resolvedTitle}
            </h2>
            <p className="text-[var(--paper)]/70 text-[clamp(1rem,1.5vw,1.1875rem)] leading-relaxed max-w-xl">
              {resolvedDesc}
            </p>
          </div>

          {/* Right — actions + trust facts with refined layout */}
          <div className="lg:col-span-5 flex flex-col gap-10">
            <div className="flex flex-col gap-3">
              <Button
                asChild
                size="lg"
                className="group relative bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--signal)] hover:text-white transition-all duration-300 font-semibold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-100"
              >
                <Link href={resolvedPrimaryUrl} className="inline-flex items-center gap-2.5 justify-center">
                  {resolvedPrimaryText}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" strokeWidth={2} />
                </Link>
              </Button>

              {resolvedSecondaryText && resolvedSecondaryUrl && (
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="text-[var(--paper)]/70 hover:text-[var(--paper)] hover:bg-[var(--paper)]/10 transition-all duration-300 border border-[var(--paper)]/20 hover:border-[var(--paper)]/40"
                >
                  <Link href={resolvedSecondaryUrl}>{resolvedSecondaryText}</Link>
                </Button>
              )}
            </div>

            {/* Trust facts with visual hierarchy */}
            <ul className="flex flex-col gap-3 border-t border-[var(--paper)]/15 pt-8">
              {points.map((pt) => (
                <li key={pt} className="flex items-start gap-3 text-[var(--paper)]/65 text-sm leading-relaxed">
                  <svg className="shrink-0 mt-0.5 h-4 w-4 text-[var(--brand-green)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </section>
  )
}
