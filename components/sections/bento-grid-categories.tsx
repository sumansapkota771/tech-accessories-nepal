"use client"

import { motion } from "framer-motion"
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

// Curated accent colors for each category slot — ensures visual variety without relying on data
const SLOT_ACCENTS = [
  { from: "from-violet-600/80", to: "to-violet-900/90" },
  { from: "from-emerald-600/80", to: "to-emerald-900/90" },
  { from: "from-amber-500/80",   to: "to-orange-800/90"  },
  { from: "from-sky-600/80",     to: "to-sky-900/90"     },
  { from: "from-rose-600/80",    to: "to-rose-900/90"    },
  { from: "from-teal-600/80",    to: "to-teal-900/90"    },
]

export function BentoGridCategories({ categories }: { categories: BentoCategory[] }) {
  if (!categories || categories.length === 0) return null

  const displayCats = categories.slice(0, 6)

  return (
    <section className="py-12 lg:py-20 bg-[var(--paper)] border-b border-[var(--rule)]">
      <div className="shell">

        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-10"
        >
          <div>
            <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-2">
              Collections
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
          >
            <span>All categories</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
          </Link>
        </motion.div>

        {/* Category Grid — Hero first, then 2-up, then 3-up on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">

          {/* Hero tile — spans full width on mobile, 2 cols on desktop */}
          {displayCats[0] && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="col-span-2 md:col-span-2"
            >
              <CategoryCard
                category={displayCats[0]}
                accent={SLOT_ACCENTS[0]}
                aspectClass="aspect-[16/7] md:aspect-[16/7]"
                titleClass="text-2xl sm:text-3xl lg:text-4xl"
                heroCard
              />
            </motion.div>
          )}

          {/* Second tile — right column on desktop */}
          {displayCats[1] && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="col-span-2 sm:col-span-1"
            >
              <CategoryCard
                category={displayCats[1]}
                accent={SLOT_ACCENTS[1]}
                aspectClass="aspect-[4/3] sm:aspect-square md:aspect-[4/5]"
                titleClass="text-xl sm:text-2xl"
              />
            </motion.div>
          )}

          {/* Remaining 4 tiles in a 2x2 (mobile) or distributed 3-col (desktop) */}
          {displayCats.slice(2).map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: (i + 2) * 0.06 }}
              className="col-span-1"
            >
              <CategoryCard
                category={cat}
                accent={SLOT_ACCENTS[i + 2]}
                aspectClass="aspect-[4/3] sm:aspect-square"
                titleClass="text-base sm:text-lg lg:text-xl"
              />
            </motion.div>
          ))}

        </div>
      </div>
    </section>
  )
}

function CategoryCard({
  category,
  accent,
  aspectClass,
  titleClass,
  heroCard = false,
}: {
  category: BentoCategory
  accent: { from: string; to: string }
  aspectClass: string
  titleClass: string
  heroCard?: boolean
}) {
  return (
    <Link
      href={`/categories/${category.id}`}
      className={`group relative block w-full overflow-hidden bg-[var(--paper-sunk)] ${aspectClass}`}
      style={{ borderRadius: heroCard ? "12px" : "10px" }}
    >
      {/* Image */}
      {category.image_url ? (
        <Image
          src={category.image_url}
          alt={category.name}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 will-change-transform group-hover:scale-[1.06]"
        />
      ) : (
        /* Placeholder pattern when no image */
        <div className={`absolute inset-0 bg-gradient-to-br ${accent.from} ${accent.to} opacity-90`} />
      )}

      {/* Gradient scrim — strong at bottom for label legibility */}
      <div
        className={`absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/0 transition-opacity duration-300 group-hover:from-black/85`}
      />

      {/* Coloured accent bar at top when image present */}
      {category.image_url && (
        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${accent.from} ${accent.to} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
      )}

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5 lg:p-6">

        {/* Top — badge */}
        <div className="flex items-start justify-between">
          {category.is_trending && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--signal)] text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-sm">
              <TrendingUp className="h-3 w-3" />
              Trending
            </span>
          )}
        </div>

        {/* Bottom — name + count + arrow */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <h3 className={`font-display font-bold text-white leading-tight ${titleClass} drop-shadow-sm transition-transform duration-300 group-hover:translate-y-[-2px]`}>
              {category.name}
            </h3>
            {category.product_count != null && category.product_count > 0 && (
              <p className="text-white/70 text-xs sm:text-sm mt-0.5 font-medium">
                {category.product_count}+ products
              </p>
            )}
          </div>

          {/* Arrow chip */}
          <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center group-hover:bg-white group-hover:scale-110 transition-all duration-300 shadow-sm">
            <ArrowRight className="h-4 w-4 text-white group-hover:text-[var(--ink)] transition-colors" strokeWidth={2} />
          </div>
        </div>
      </div>
    </Link>
  )
}
