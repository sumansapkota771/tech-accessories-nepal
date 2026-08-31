import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { CategoryProducts } from "@/components/categories/category-products"
import { getCategoryById } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import type { Metadata } from "next"

interface CategoryPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { id } = await params
  const category = await getCategoryById(id)

  if (!category) return { title: "Category Not Found" }

  return {
    title: `${category.name} â€” Tech Accessories Nepal`,
    description: category.description?.slice(0, 160) || `Browse authentic ${category.name} products at Tech Accessories Nepal.`,
    alternates: { canonical: getCanonicalUrl(`/categories/${id}`) },
  }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { id } = await params
  const category = await getCategoryById(id)

  if (!category) {
    notFound()
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <JsonLdScript
          data={getBreadcrumbSchema([
            { name: "Home", url: "/" },
            { name: "Categories", url: "/categories" },
            { name: category.name, url: `/categories/${category.id}` },
          ])}
        />
        <div className="shell py-12 lg:py-16">
          {/* Breadcrumbs */}
          <div className="mb-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Categories", href: "/categories" },
                { label: category.name },
              ]}
            />
          </div>

          {/* Category Editorial Header */}
          <div className="mb-12 pb-8 border-b border-[var(--rule)]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              {category.image_url && (
                <div className="w-24 h-24 rounded-sm bg-[var(--paper-sunk)] border border-[var(--rule)] overflow-hidden shrink-0 relative">
                  <Image
                    src={category.image_url}
                    alt={category.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
              )}
              <div>
                <p className="t-label text-[var(--signal-ink)] mb-2">Category Collection</p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-2">
                  {category.name}
                </h1>
                {category.description && (
                  <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">
                    {category.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          <CategoryProducts categoryId={category.id} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
