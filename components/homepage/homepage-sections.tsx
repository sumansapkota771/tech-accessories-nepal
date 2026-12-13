import type { ResolvedHomepageSection } from "@/lib/catalog"
import { FeaturedOffers } from "@/components/sections/featured-offers"
import { MobileAppQuickNav } from "@/components/sections/mobile-app-quick-nav"
import { TrustStrip } from "@/components/sections/trust-strip"
import { BentoGridCategories } from "@/components/sections/bento-grid-categories"
import { MagneticProductGrid } from "@/components/sections/magnetic-product-grid"
import { ParallaxProductShowcase } from "@/components/sections/parallax-product-showcase"
import { MarqueeTestimonials } from "@/components/sections/marquee-testimonials"
import { ModernCTA } from "@/components/sections/modern-cta"
import { ArticlesBand } from "@/components/sections/articles-band"
import { StudentMakerBand } from "@/components/sections/student-maker-band"
import { MarketplaceStats } from "@/components/sections/marketplace-stats"

function SectionProducts({ entry }: { entry: ResolvedHomepageSection }) {
  const { section } = entry

  switch (section.section_type) {
    case "new_arrivals":
      return (
        <ParallaxProductShowcase products={entry.products ?? []} title={section.title || "New arrivals"} />
      )
    case "popular_category": {
      if (!entry.products || entry.products.length === 0) return null
      return (
        <MagneticProductGrid
          products={entry.products}
          title={section.title || entry.category?.name || "Popular category"}
          label={section.eyebrow || undefined}
          viewAllHref={entry.category ? `/categories/${entry.category.id}` : "/categories"}
          viewAllLabel="Browse category"
        />
      )
    }
    case "popular_brand": {
      if (!entry.products || entry.products.length === 0) return null
      return (
        <MagneticProductGrid
          products={entry.products}
          title={section.title || entry.brand?.name || "Popular brand"}
          label={section.eyebrow || undefined}
          viewAllHref={entry.brand ? `/brands/${entry.brand.slug}` : "/brands"}
          viewAllLabel="Shop the brand"
        />
      )
    }
    default:
      if (!entry.products || entry.products.length === 0) return null
      return (
        <MagneticProductGrid
          products={entry.products}
          title={section.title || "Products"}
          label={section.eyebrow || undefined}
          viewAllHref={section.cta_url || "/products"}
          viewAllLabel={section.cta_text || "View all"}
        />
      )
  }
}

export function HomepageSections({ sections }: { sections: ResolvedHomepageSection[] }) {
  return (
    <div className="flex flex-col">
      {sections.map((entry) => {
        const { section } = entry

        switch (section.section_type) {
          case "hero":
            return (
              <div key={section.id}>
                <MobileAppQuickNav
                  categories={
                    entry.categories?.map((c) => ({
                      id: c.id,
                      name: c.name,
                      slug: c.slug,
                      image_url: c.image_url,
                    })) ?? []
                  }
                />
                <div className="shell py-4">
                  <FeaturedOffers />
                </div>
              </div>
            )
          case "category_discovery":
            return (
              <div key={section.id}>
                <BentoGridCategories
                  categories={(entry.categories ?? [])
                    .filter((c) => c.product_count > 0)
                    .map((c) => ({
                      id: c.id,
                      name: c.name,
                      slug: c.slug ?? "",
                      image_url: c.image_url ?? "",
                      product_count: c.product_count,
                    }))}
                />
              </div>
            )
          case "trust":
            return (
              <div key={section.id}>
                <TrustStrip />
              </div>
            )
          case "testimonials":
            return (
              <div key={section.id}>
                <MarqueeTestimonials />
              </div>
            )
          case "student_maker":
            return (
              <div key={section.id}>
                <StudentMakerBand categories={entry.makerCategories ?? []} />
              </div>
            )
          case "articles":
            return (
              <div key={section.id}>
                <ArticlesBand posts={entry.posts ?? []} />
              </div>
            )
          case "cta":
            return (
              <div key={section.id}>
                <ModernCTA
                  title={entry.cta?.title ?? undefined}
                  description={entry.cta?.description ?? undefined}
                  primaryCtaText={entry.cta?.cta_primary_text ?? undefined}
                  primaryCtaUrl={entry.cta?.cta_primary_url ?? undefined}
                  secondaryCtaText={entry.cta?.cta_secondary_text ?? undefined}
                  secondaryCtaUrl={entry.cta?.cta_secondary_url ?? undefined}
                  trustPoints={entry.cta?.trust_points ?? undefined}
                />
              </div>
            )
          case "stats":
            return (
              <div key={section.id}>
                <MarketplaceStats />
              </div>
            )
          default:
            return (
              <div key={section.id}>
                <SectionProducts entry={entry} />
              </div>
            )
        }
      })}
    </div>
  )
}