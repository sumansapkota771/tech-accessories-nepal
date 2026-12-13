import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { MagneticProductGrid } from "@/components/sections/magnetic-product-grid"
import { ArticlesBand } from "@/components/sections/articles-band"
import { getBrandPage, getGuidesForProduct } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"

interface BrandPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: BrandPageProps): Promise<Metadata> {
  const { slug } = await params
  const result = await getBrandPage(slug)
  if (!result) return { title: "Brand Not Found" }
  const metaTitle = (result.brand.meta_title || `${result.brand.name}`)
    .replace(/\s*[-–—|]\s*Tech Accessories Nepal\s*$/i, "")
    .trim()
  return {
    title: metaTitle,
    description:
      result.brand.meta_description ||
      result.brand.description?.slice(0, 160) ||
      `Shop authentic ${result.brand.name} products at Tech Accessories Nepal with manufacturer warranty.`,
    alternates: { canonical: getCanonicalUrl(`/brands/${slug}`) },
  }
}

export const dynamic = "force-dynamic"

export default async function BrandPage({ params }: BrandPageProps) {
  const { slug } = await params
  const result = await getBrandPage(slug)

  if (!result) notFound()

  const { brand, products } = result
  const brandJsonLd = {
    "@context": "https://schema.org",
    "@type": "Brand",
    name: brand.name,
    ...(brand.description ? { description: brand.description } : {}),
  }

  const guides = products[0] ? await getGuidesForProduct(products[0].id) : []

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(brandJsonLd) }} />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Brands", href: "/brands" }, { label: brand.name }]} />

          <div className="mt-6 mb-12 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Brand</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-2">
              {brand.name}
            </h1>
            {brand.description && (
              <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">{brand.description}</p>
            )}
          </div>

          {products.length > 0 ? (
            <MagneticProductGrid
              products={products}
              title={`${brand.name} products`}
              label={`${products.length} in stock`}
              viewAllLabel="View all products"
              cardCount={products.length}
            />
          ) : (
            <div className="rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-14 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">
                {brand.name} is restocking
              </p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto">
                New {brand.name} stock is on the way. Check back soon or browse the full catalogue.
              </p>
            </div>
          )}

          {guides.length > 0 && (
            <div className="mt-16 border-t border-[var(--rule)] pt-10">
              <ArticlesBand posts={guides} />
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}