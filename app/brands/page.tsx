import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { getBrandSummaries } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"

export const metadata: Metadata = {
  title: "Brands",
  description:
    "Browse the brands behind the gear. Authentic, warranty-backed tech accessories from the brands you trust — sales and support across Nepal.",
  alternates: { canonical: getCanonicalUrl("/brands") },
}

export const dynamic = "force-dynamic"

export default async function BrandsIndexPage() {
  const brands = await getBrandSummaries()
  const shopable = brands.filter((b) => b.product_count > 0)
  const listed = brands.filter((b) => b.product_count === 0)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Brands" }]} />

          <div className="mb-12 mt-6 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Brands we stock</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-2">
              Shop by brand
            </h1>
            <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">
              Every product at Tech Accessories Nepal is sourced from verified distributors with authentic manufacturer
              warranty — no grey market, no rubber band ties.
            </p>
          </div>

          {shopable.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-16">
              {shopable.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/brands/${brand.slug}`}
                  className="group flex flex-col gap-4 border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 hover:border-[var(--signal)]/50 hover:shadow-md transition-all duration-300"
                >
                  {brand.logo_url ? (
                    <div className="relative h-12">
                      <Image
                        src={brand.logo_url}
                        alt={`${brand.name} logo`}
                        fill
                        sizes="160px"
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <p className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors">
                      {brand.name}
                    </p>
                  )}
                  <span className="t-meta text-[var(--ink-3)]">
                    {brand.product_count} product{brand.product_count === 1 ? "" : "s"}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mb-16 rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-14 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">
                Brand pages are warming up
              </p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto mb-6">
                We&apos;re organising the catalogue by brand. In the meantime, every product is already tagged — big
                brand drops land here first.
              </p>
              <Link
                href="/categories"
                className="inline-flex items-center px-5 py-2.5 bg-[var(--ink)] text-[var(--paper)] font-semibold hover:opacity-90 transition-opacity"
              >
                Browse categories
              </Link>
            </div>
          )}

          {listed.length > 0 && (
            <div className="mt-4">
              <p className="t-label text-[var(--ink-3)] uppercase tracking-widest mb-5">Catalogue index</p>
              <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                {listed.sort((a, b) => a.name.localeCompare(b.name)).map((brand) => (
                  <li key={brand.id} className="flex items-baseline justify-between gap-3 border-b border-[var(--rule)] py-2.5">
                    <span className="font-medium text-[var(--ink)]">{brand.name}</span>
                    <span className="t-meta text-[var(--ink-3)]">restocking</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}