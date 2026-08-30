import Link from "next/link"
import Image from "next/image"
import { ArrowRight, TrendingUp } from "lucide-react"

interface BentoCategory {
  id: string
  name: string
  slug: string
  image_url: string
  product_count?: number
  is_trending?: boolean
}

export function BentoGridCategories({ categories }: { categories: BentoCategory[] }) {
  if (!categories || categories.length === 0) return null

  const displayCats = categories.slice(0, 6)
  const [cat0, cat1, cat2, ...rest] = displayCats

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band-tight">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-10">
          <div>
            <p className="t-label text-[var(--ink-3)] uppercase tracking-widest mb-2">
              Collections
            </p>
            <h2 className="t-heading text-[var(--ink)]">Shop by category</h2>
          </div>
          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
          >
            All categories
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Bento grid — balanced L-shape: tall hero fills the left, tiles fill the
            right column and bottom row, so the 3-column layout has no dangling card */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:auto-rows-fr">
          {/* Hero tile — spans 2 rows on desktop for an even, balanced grid */}
          {cat0 && (
            <div className="col-span-2 md:col-span-2 md:row-span-2">
              <CategoryCard
                category={cat0}
                aspectClass="aspect-[16/7] md:aspect-auto md:h-full"
                titleClass="text-xl sm:text-2xl"
              />
            </div>
          )}

          {/* Right column — two tiles stacked beside the hero */}
          {cat1 && (
            <div className="col-span-1 sm:col-span-1 md:col-span-1">
              <CategoryCard
                category={cat1}
                aspectClass="aspect-[4/3] md:aspect-auto md:h-full"
                titleClass="text-lg sm:text-xl"
              />
            </div>
          )}
          {cat2 && (
            <div className="col-span-1 sm:col-span-1 md:col-span-1">
              <CategoryCard
                category={cat2}
                aspectClass="aspect-[4/3] md:aspect-auto md:h-full"
                titleClass="text-base sm:text-lg"
              />
            </div>
          )}

          {/* Bottom row — remaining tiles fill the full width */}
          {rest.map((cat) => (
            <div key={cat.id} className="col-span-1">
              <CategoryCard
                category={cat}
                aspectClass="aspect-[4/3]"
                titleClass="text-base sm:text-lg"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CategoryCard({
  category,
  aspectClass,
  titleClass,
}: {
  category: BentoCategory
  aspectClass: string
  titleClass: string
}) {
  return (
    <Link
      href={`/categories/${category.id}`}
      className={`group relative block w-full overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)] rounded-sm hover:border-[var(--rule-strong)] transition-colors duration-300 ${aspectClass}`}
    >
      {/* Image */}
      {category.image_url ? (
        <Image
          src={category.image_url}
          alt={category.name}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-[var(--ease-out)] will-change-transform group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 bg-[var(--paper-sunk)]" />
      )}

      {/* Gradient scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
        {/* Top badges */}
        <div>
          {category.is_trending && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--signal)] text-white text-[0.625rem] font-bold uppercase tracking-wider">
              <TrendingUp className="h-3 w-3" />
              Trending
            </span>
          )}
        </div>

        {/* Bottom — name + count */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <h3
              className={`font-display font-bold text-white leading-tight ${titleClass} transition-transform duration-300 group-hover:translate-y-[-2px]`}
            >
              {category.name}
            </h3>
            {category.product_count != null && category.product_count > 0 && (
              <p className="text-white/65 text-xs mt-0.5">
                {category.product_count}+ products
              </p>
            )}
          </div>

          {/* Arrow — circular, white, fills solid on hover */}
          <div className="shrink-0 h-8 w-8 rounded-full bg-white/20 border border-white/30 flex items-center justify-center group-hover:bg-white transition-colors duration-300">
            <ArrowRight
              className="h-3.5 w-3.5 text-white group-hover:text-[var(--ink)] transition-colors duration-300"
              strokeWidth={2}
            />
          </div>
        </div>
      </div>
    </Link>
  )
}
