import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[var(--paper)] pt-8 pb-16 lg:pt-16 lg:pb-24 border-b border-[var(--rule)]">
      <div className="shell">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Content */}
          <div className="lg:col-span-5 space-y-8 relative z-10">
            <div className="space-y-5">
              <p className="t-label text-[var(--ink-3)] uppercase tracking-wider">
                Nepal&apos;s tech accessories store
              </p>
              <h1 className="font-display text-[3.25rem] sm:text-[4.5rem] lg:text-[5rem] font-bold leading-[1.0] tracking-[-0.035em] text-[var(--ink)]">
                Gear that<br />simply works.
              </h1>
              <p className="t-body text-base max-w-sm text-[var(--ink-2)]">
                Chargers, cables, audio and accessories — sourced from verified distributors and delivered nationwide.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" variant="signal" asChild className="w-full sm:w-auto text-[0.875rem]">
                <Link href="/products">Shop All Products</Link>
              </Button>
              <Button size="lg" variant="ghost" asChild className="w-full sm:w-auto text-[0.875rem] text-[var(--ink-2)] hover:text-[var(--ink)]">
                <Link href="/categories" className="inline-flex items-center gap-1.5">
                  Browse Categories
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
              </Button>
            </div>
          </div>

          {/* Hero Imagery */}
          <div className="lg:col-span-7 relative group">
            <div className="aspect-[4/3] lg:aspect-[4/3.5] w-full overflow-hidden bg-[var(--paper-sunk)] relative">
              <Image
                src="/placeholder.svg?height=800&width=1000"
                alt="Premium tech accessories — chargers, cables, audio gear"
                fill
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover object-center transition-transform duration-[1.5s] ease-[var(--ease-out)] group-hover:scale-[1.03]"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
