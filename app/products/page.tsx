import { Suspense } from "react"

export const revalidate = 600 // 10 minutes
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { ProductsGrid } from "@/components/products/products-grid"
import { ProductsFilters } from "@/components/products/products-filters"
import { ProductsSkeleton } from "@/components/products/products-skeleton"
import { getCategorySummaries } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

interface ProductsPageProps {
  searchParams: Promise<{
    search?: string
    category?: string
    sort?: string
    min_price?: string
    max_price?: string
    in_stock?: string
    featured?: string
    page?: string
  }>
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams
  const title = params.search
    ? `Search: "${params.search}"`
    : "All Products & Curated Hardware"
  const description = params.search
    ? `Browse search results for "${params.search}" across our authenticated tech catalogue.`
    : "Discover our complete collection of certified cables, chargers, audio, mounts, and accessories."

  return { title, description, alternates: { canonical: getCanonicalUrl("/products") } }
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams
  const categories = await getCategorySummaries()
  const filterCategories = categories
    .filter((c) => c.product_count > 0)
    .map((c) => ({ id: c.id, name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell pt-8 lg:pt-16 pb-16 md:pb-16">
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Catalogue Index</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-3">
              {params.search ? `Search: "${params.search}"` : "All Accessories"}
            </h1>
            <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl hidden sm:block">
              {params.search
                ? `Showing curated results for query "${params.search}" across all categories.`
                : "Engineered hardware, certified cables, premium audio, and device accessories with nationwide delivery."}
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Filters Sidebar */}
            <div className="lg:col-span-3 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1">
              <Suspense fallback={null}>
                <ProductsFilters categories={filterCategories} />
              </Suspense>
            </div>

            {/* Products Grid */}
            <div className="lg:col-span-9">
              <Suspense fallback={<ProductsSkeleton />}>
                <ProductsGrid searchParams={params} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
