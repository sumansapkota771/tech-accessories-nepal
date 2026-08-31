import { ProductCard } from "@/components/ui/product-card"
import { ProductsPagination } from "@/components/products/products-pagination"
import { ProductsSort } from "@/components/products/products-sort"
import { ActiveFilterChips } from "@/components/products/active-filter-chips"
import { searchProducts } from "@/lib/catalog"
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
  const page = Number.parseInt(searchParams.page || "1")
  const limit = 12

  const result = await searchProducts({
    search: searchParams.search,
    categoryIds: searchParams.category ? searchParams.category.split(",").filter(Boolean) : undefined,
    minPrice: searchParams.min_price ? Number.parseFloat(searchParams.min_price) : null,
    maxPrice: searchParams.max_price ? Number.parseFloat(searchParams.max_price) : null,
    inStock: searchParams.in_stock === "true" ? true : undefined,
    featured: searchParams.featured === "true" ? true : undefined,
    sort: searchParams.sort as "newest" | "price_asc" | "price_desc" | "name_asc" | "rating" | "popular",
    page,
    limit,
  })

  const products = result.products as Product[]
  const total = result.total
  const categoryNamesMap = result.categoryNames
  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="space-y-3 pb-4 border-b border-[var(--rule)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <p className="t-meta text-[var(--ink-2)]">
            Showing <span className="font-semibold text-[var(--ink)]">{products.length}</span> of{" "}
            <span className="font-semibold text-[var(--ink)]">{total}</span> items
          </p>
          <ProductsSort />
        </div>
        <ActiveFilterChips categoryNames={categoryNamesMap} />
      </div>

      {/* Products Grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-10 sm:gap-y-12">
          {products.map((product: Product) => (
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