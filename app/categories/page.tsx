export const revalidate = 600 // 10 minutes

import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { CategoriesGrid } from "@/components/categories/categories-grid"
import { getCategorySummaries } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Taxonomy & Categories",
  description: "Browse our complete range of certified tech accessories categorized by device ecosystem and hardware function.",
  alternates: { canonical: getCanonicalUrl("/categories") },
}

export default async function CategoriesPage() {
  const categories = await getCategorySummaries()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <div className="mb-12 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Category Taxonomy</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-3">
              Hardware Taxonomy
            </h1>
            <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">
              Explore our curated selection categorized by functional capability, compatibility, and device ecosystems.
            </p>
          </div>

          <CategoriesGrid categories={categories} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
