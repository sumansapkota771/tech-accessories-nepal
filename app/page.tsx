import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { MobileAppQuickNav } from "@/components/sections/mobile-app-quick-nav"
import { TrustStrip } from "@/components/sections/trust-strip"
import { BentoGridCategories } from "@/components/sections/bento-grid-categories"
import { MagneticProductGrid } from "@/components/sections/magnetic-product-grid"
import { WhyChooseUs } from "@/components/sections/why-choose-us"
import { ParallaxProductShowcase } from "@/components/sections/parallax-product-showcase"
import { MarqueeTestimonials } from "@/components/sections/marquee-testimonials"
import { ModernCTA } from "@/components/sections/modern-cta"
import { BlogSection } from "@/components/sections/blog-section"
import { FeaturedOffers } from "@/components/sections/featured-offers"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"

export const metadata: Metadata = {
  title: "Tech Accessories Nepal — Chargers, Cables, Audio & More",
  description:
    "Premium tech accessories from verified distributors. Fast delivery across Nepal, cash on delivery, and authentic manufacturer warranty. Shop chargers, cables, audio gear and more.",
  openGraph: {
    title: "Tech Accessories Nepal — Premium Tech Gear",
    description:
      "Tech accessories with fast delivery across Nepal. Authentic products, manufacturer warranty included.",
  },
}

export const dynamic = "force-dynamic"

export default async function HomePage() {
  let categories: any[] = []
  let featuredProducts: any[] = []
  let newProducts: any[] = []
  let trendingProducts: any[] = []
  let contentMap: Record<string, any> = {}

  try {
    const supabase = await createClient()

    // Homepage CMS content
    const { data: contentData } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("is_active", true)

    if (contentData) {
      contentData.forEach((row) => {
        contentMap[row.section_type] = row
      })
    }

    // Categories
    const { data: categoriesData } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order")
      .limit(6)

    if (categoriesData) categories = categoriesData

    // Featured products
    const { data: featuredData } = await supabase
      .from("products")
      .select(`*, categories ( id, name )`)
      .eq("is_featured", true)
      .eq("is_active", true)
      .limit(8)

    if (featuredData) {
      const ratings = await getProductRatings(supabase, featuredData.map((p) => p.id))
      featuredProducts = attachRatings(featuredData, ratings)
    }

    // New arrivals
    const { data: newData } = await supabase
      .from("products")
      .select(`*, categories ( id, name )`)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(8)

    if (newData) {
      const ratings = await getProductRatings(supabase, newData.map((p) => p.id))
      newProducts = attachRatings(newData, ratings)
    }

    // Trending = most-reviewed active products (real engagement signal)
    const { data: trendingReviewRows } = await supabase
      .from("reviews")
      .select("product_id")
      .eq("is_hidden", false)

    if (trendingReviewRows && trendingReviewRows.length > 0) {
      const counts = new Map<string, number>()
      for (const row of trendingReviewRows as { product_id: string }[]) {
        counts.set(row.product_id, (counts.get(row.product_id) || 0) + 1)
      }
      const trendingIds = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([id]) => id)

      const { data: trendingData } = await supabase
        .from("products")
        .select(`*, categories ( id, name )`)
        .in("id", trendingIds)
        .eq("is_active", true)

      if (trendingData) {
        trendingProducts = trendingIds
          .map((id) => trendingData.find((p) => p.id === id))
          .filter(Boolean)
      }
    }
  } catch (error) {
    console.error("Error fetching homepage data:", error)
  }

  const commitmentsRow = contentMap["commitments"]
  const ctaRow = contentMap["cta"]

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />

      <main className="flex-1" id="main-content">

        {/* 0. Mobile-only: Daraz-style category shortcut rail — at the very top, right after the header */}
        <MobileAppQuickNav categories={categories} />

        {/* 0b. Featured Offers — 16:9 auto-sliding promo + two tiles + shop CTA */}
        <div className="shell py-4">
          <FeaturedOffers />
        </div>

        {/* 0c. Trending items — most-reviewed products */}
        {trendingProducts.length > 0 && (
          <MagneticProductGrid
            products={trendingProducts}
            title="Trending items"
            label="Trending"
            viewAllHref="/products"
            viewAllLabel="View all"
          />
        )}

        {/* 2. Trust strip — 5 concrete facts, no stats */}
        <TrustStrip />

        {/* 3. Category discovery */}
        {categories.length > 0 && <BentoGridCategories categories={categories} />}

        {/* 4. Featured products */}
        {featuredProducts.length > 0 && (
          <MagneticProductGrid
            products={featuredProducts}
            title="Featured products"
            label="Featured"
            viewAllHref="/featured"
          />
        )}

        {/* 5. New arrivals */}
        {newProducts.length > 0 && (
          <ParallaxProductShowcase products={newProducts} title="New arrivals" />
        )}

        {/* 6. Commitments — the WhyChooseUs table is already correctly designed */}
        <WhyChooseUs
          badge={commitmentsRow?.badge_text}
          title={commitmentsRow?.title}
          commitments={commitmentsRow?.metadata?.items}
        />

        {/* 7. Customer reviews — real data only, no fake testimonials */}
        <MarqueeTestimonials />

        {/* 8. Blog — editorial articles */}
        <BlogSection />

        {/* 9. Closing CTA — dark ground, commerce-first */}
        <ModernCTA
          title={ctaRow?.title}
          description={ctaRow?.description}
          primaryCtaText={ctaRow?.cta_primary_text}
          primaryCtaUrl={ctaRow?.cta_primary_url}
          secondaryCtaText={ctaRow?.cta_secondary_text}
          secondaryCtaUrl={ctaRow?.cta_secondary_url}
          trustPoints={ctaRow?.metadata?.trust_points}
        />

      </main>

      <Footer />
    </div>
  )
}
