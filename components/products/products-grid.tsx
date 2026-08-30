import { createClient } from "@/lib/supabase/server"
import { ProductCard } from "@/components/ui/product-card"
import { ProductsPagination } from "@/components/products/products-pagination"
import { ProductsSort } from "@/components/products/products-sort"
import { ActiveFilterChips } from "@/components/products/active-filter-chips"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"
import type { Product } from "@/lib/types"

interface ProductsGridProps {
  searchParams: {
    search?: string
    category?: string
    sort?: string
    min_price?: string
    max_price?: string
    in_stock?: string
    featured?: string
    page?: string
  }
}

export async function ProductsGrid({ searchParams }: ProductsGridProps) {
  const supabase = await createClient()
  const page = Number.parseInt(searchParams.page || "1")
  const limit = 12
  const offset = (page - 1) * limit

  // Build query
  let query = supabase
    .from("products")
    .select(
      `
      *,
      categories (
        id,
        name
      )
    `,
      { count: "exact" },
    )
    .eq("is_active", true)
    .eq("is_deleted", false)

  // Multi-category filter
  if (searchParams.category) {
    const categories = searchParams.category.split(",").filter(Boolean)
    if (categories.length === 1) {
      query = query.eq("category_id", categories[0])
    } else if (categories.length > 1) {
      query = query.in("category_id", categories)
    }
  }

  // Search across name, brand, and SKU
  if (searchParams.search) {
    const term = searchParams.search.trim()
    query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%,sku.ilike.%${term}%`)
  }

  // Price range
  if (searchParams.min_price) {
    query = query.gte("price", Number.parseFloat(searchParams.min_price))
  }
  if (searchParams.max_price) {
    query = query.lte("price", Number.parseFloat(searchParams.max_price))
  }

  // In stock filter
  if (searchParams.in_stock === "true") {
    query = query.gt("stock_quantity", 0)
  }

  // Featured filter
  if (searchParams.featured === "true") {
    query = query.eq("is_featured", true)
  }

  // Sorting
  switch (searchParams.sort) {
    case "price_asc":
      query = query.order("price", { ascending: true })
      break
    case "price_desc":
      query = query.order("price", { ascending: false })
      break
    case "name_asc":
      query = query.order("name", { ascending: true })
      break
    case "rating":
      query = query.order("avg_rating", { ascending: false })
      break
    case "popular":
      query = query.order("review_count", { ascending: false })
      break
    default:
      query = query.order("created_at", { ascending: false })
  }

  // Pagination
  query = query.range(offset, offset + limit - 1)

  const { data: products, error, count } = await query

  if (error) {
    console.error("Error fetching products:", error)
    return <div className="text-center py-12 text-[var(--critical)]">Error loading products. Please try again.</div>
  }

  const totalPages = Math.ceil((count || 0) / limit)
  const ratings = await getProductRatings(supabase, (products || []).map((p) => p.id))
  const productsWithRatings = attachRatings(products || [], ratings)

  // Fetch category names for active chips if category param is present
  const categoryNamesMap: Record<string, string> = {}
  if (searchParams.category) {
    const categoryIds = searchParams.category.split(",").filter(Boolean)
    const { data: catData } = await supabase.from("categories").select("id, name").in("id", categoryIds)
    if (catData) {
      for (const c of catData) {
        categoryNamesMap[c.id] = c.name
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="space-y-3 pb-4 border-b border-[var(--rule)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <p className="t-meta text-[var(--ink-2)]">
            Showing <span className="font-semibold text-[var(--ink)]">{products?.length || 0}</span> of{" "}
            <span className="font-semibold text-[var(--ink)]">{count || 0}</span> items
          </p>
          <ProductsSort />
        </div>
        <ActiveFilterChips categoryNames={categoryNamesMap} />
      </div>

      {/* Products Grid */}
      {productsWithRatings && productsWithRatings.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-10 sm:gap-y-12">
          {productsWithRatings.map((product: Product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 px-6 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)]">
          <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2 tracking-tight">
            No matching accessories found
          </p>
          <p className="t-body text-sm text-[var(--ink-2)] max-w-md mx-auto mb-6">
            We couldn&apos;t find any items matching your active filter criteria. Try broadening your parameters or exploring our curated categories.
          </p>
          <ActiveFilterChips categoryNames={categoryNamesMap} />
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-8 border-t border-[var(--rule)]">
          <ProductsPagination currentPage={page} totalPages={totalPages} searchParams={searchParams} />
        </div>
      )}
    </div>
  )
}

