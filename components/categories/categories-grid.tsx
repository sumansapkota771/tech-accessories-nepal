import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import type { Category } from "@/lib/types"

interface CategoriesGridProps {
  categories: Category[]
}

export async function CategoriesGrid({ categories }: CategoriesGridProps) {
  const supabase = await createClient()

  // Get product counts for each category
  const categoriesWithCounts = await Promise.all(
    categories.map(async (category) => {
      const { count } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("category_id", category.id)
        .eq("is_active", true)

      return {
        ...category,
        productCount: count || 0,
      }
    }),
  )

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8">
      {categoriesWithCounts.map((category) => (
        <Link
          key={category.id}
          href={`/categories/${category.id}`}
          className="group relative flex flex-col rounded-sm overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)] hover:border-[var(--rule-strong)] transition-all duration-300"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--paper-sunk)]">
            <Image
              src={category.image_url || "/placeholder.svg?height=400&width=500"}
              alt={category.name}
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-40 group-hover:opacity-60 transition-opacity" />
            <div className="absolute top-3 right-3">
              <span className="px-2.5 py-1 rounded-sm bg-[var(--paper)]/90 backdrop-blur text-[var(--ink)] text-xs font-semibold tabular-nums shadow-sm">
                {category.productCount} {category.productCount === 1 ? "Item" : "Items"}
              </span>
            </div>
          </div>

          <div className="p-6 flex flex-col flex-1 justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="font-display text-xl font-bold text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors">
                  {category.name}
                </h3>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
              </div>

              {category.description && (
                <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2 leading-relaxed">
                  {category.description}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between t-meta text-[var(--signal-ink)] font-semibold">
              <span>View collection</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
