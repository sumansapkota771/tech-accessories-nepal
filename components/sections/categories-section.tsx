import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { ScrollReveal } from "@/components/ui/scroll-reveal"
import type { Category } from "@/lib/types"

export async function CategoriesSection() {
  let categories: Category[] = []

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.from("categories").select("*").order("sort_order").limit(7)

    if (!error && data) {
      categories = data
    }
  } catch {
    // Supabase unavailable
  }

  if (categories.length === 0) return null

  const [primary, secondary, ...rest] = categories

  return (
    <section className="py-16 lg:py-24 border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-2">Shop by Category</p>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                What are you looking for?
              </h2>
            </div>
            <Link
              href="/categories"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
            >
              <span>All categories</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
            </Link>
          </div>
        </ScrollReveal>

        {/* Asymmetric editorial grid */}
        <div className="grid grid-cols-2 md:grid-cols-12 gap-3 lg:gap-4">
          {/* Two large primary tiles */}
          {primary && (
            <ScrollReveal className="col-span-1 md:col-span-5">
              <CategoryTile category={primary} tall />
            </ScrollReveal>
          )}
          {secondary && (
            <ScrollReveal className="col-span-1 md:col-span-4" delay={60}>
              <CategoryTile category={secondary} tall />
            </ScrollReveal>
          )}

          {/* Stack of smaller tiles */}
          <div className="col-span-2 md:col-span-3 flex flex-col gap-3 lg:gap-4">
            {rest.slice(0, 3).map((category, idx) => (
              <ScrollReveal key={category.id} delay={(idx + 2) * 60}>
                <CategoryTile category={category} />
              </ScrollReveal>
            ))}
          </div>
        </div>

        {/* Overflow categories as text links */}
        {rest.length > 3 && (
          <ScrollReveal>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 pt-6 border-t border-[var(--rule)]">
              {rest.slice(3).map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.id}`}
                  className="t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </ScrollReveal>
        )}
      </div>
    </section>
  )
}

function CategoryTile({ category, tall = false }: { category: Category; tall?: boolean }) {
  return (
    <Link
      href={`/categories/${category.id}`}
      className="group relative flex flex-col overflow-hidden bg-[var(--paper-sunk)]"
    >
      <div className={`relative w-full overflow-hidden bg-[var(--paper-sunk)] ${tall ? "aspect-[3/4]" : "aspect-[3/2]"}`}>
        <Image
          src={category.image_url || "/placeholder.svg?height=480&width=360"}
          alt={category.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="font-display font-bold text-white text-sm tracking-tight leading-snug">
            {category.name}
          </p>
          <span className="t-meta text-white/60 text-[0.6875rem] group-hover:text-white/90 transition-colors">
            Shop →
          </span>
        </div>
      </div>
    </Link>
  )
}
