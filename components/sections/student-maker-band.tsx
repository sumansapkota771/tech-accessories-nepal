import Link from "next/link"
import { ArrowRight, Cpu, Sparkles } from "lucide-react"
import type { CategorySummary } from "@/lib/catalog"

interface StudentMakerBandProps {
  categories: CategorySummary[]
}

export function StudentMakerBand({ categories }: StudentMakerBandProps) {
  const active = categories.filter((c) => c.product_count > 0).slice(0, 4)
  const featured = categories.find((c) => c.maker_group && c.product_count > 0)

  return (
    <section className="surface-deep">
      <div className="shell band">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-[-0.035em] leading-[1.02]">
              Student &amp; Maker
            </h2>
            <p className="text-[var(--ink-2)] text-[clamp(1rem,1.5vw,1.1875rem)] leading-relaxed max-w-xl">
              Robotics kits, electronics components, soldering tools and STEM essentials — everything you need to turn
              an idea into something you can hold. Built for Nepal&apos;s classrooms, labs and bedroom workbenches.
            </p>

            {active.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {active.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--rule-strong)] text-[0.8125rem] font-medium text-[var(--ink-2)] hover:border-[var(--brand-blue-ink)] hover:text-[var(--ink)] transition-colors"
                  >
                    {cat.name}
                    <span className="text-[var(--ink-3)] tabular-nums">{cat.product_count}</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/student-maker"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-white text-neutral-900 px-6 py-3 font-semibold hover:bg-[var(--brand-blue-ink)] transition-colors duration-300"
              >
                Explore Student &amp; Maker
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
              </Link>
              <Link
                href={featured ? `/categories/${featured.id}` : "/products"}
                className="group inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--rule-strong)] px-6 py-3 font-medium text-[var(--ink-2)] hover:bg-[var(--paper-sunk)] transition-colors"
              >
                {featured ? `${featured.maker_group} kits` : "Shop all products"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Robotics", icon: Cpu },
                { label: "Electronics", icon: Sparkles },
              ].map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="flex flex-col items-center justify-center gap-3 aspect-square rounded-xl border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 text-center"
                >
                  <Icon className="h-8 w-8 text-[var(--brand-blue-ink)]" strokeWidth={1.5} />
                  <span className="font-display text-lg font-bold text-[var(--ink)]">{label}</span>
                  <span className="text-xs text-[var(--ink-3)]">Coming this season</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}