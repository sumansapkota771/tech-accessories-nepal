import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { EnhancedHeroSection } from "@/components/sections/enhanced-hero-section-server"
import { AnimatedStats } from "@/components/sections/animated-stats"
import { MobileAppQuickNav } from "@/components/sections/mobile-app-quick-nav"
import { BentoGridCategories } from "@/components/sections/bento-grid-categories"
import { MagneticProductGrid } from "@/components/sections/magnetic-product-grid"
import { SplitFeatureSection } from "@/components/sections/split-feature-section"
import { WhyChooseUs } from "@/components/sections/why-choose-us"
import { ParallaxProductShowcase } from "@/components/sections/parallax-product-showcase"
import { MarqueeTestimonials } from "@/components/sections/marquee-testimonials"
import { ModernCTA } from "@/components/sections/modern-cta"
import { BlogSection } from "@/components/sections/blog-section"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"

export const metadata: Metadata = {
  title: "Tech Accessories Nepal — Premium Chargers, Cables, Audio & More",
  description:
    "Discover premium tech accessories from verified distributors. Fast delivery across Nepal, cash on delivery, and authentic manufacturer warranty. Shop chargers, cables, audio gear and more.",
  openGraph: {
    title: "Tech Accessories Nepal — Premium Tech Gear",
    description:
      "Premium tech accessories with fast delivery across Nepal. Authentic products, manufacturer warranty included.",
  },
}

export default async function HomePage() {
  // Fetch data for sections
  let categories: any[] = []
  let featuredProducts: any[] = []
  let newProducts: any[] = []
  let contentMap: Record<string, any> = {}

  try {
    const supabase = await createClient()

    // Fetch dynamic homepage content
    const { data: contentData } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("is_active", true)

    if (contentData) {
      contentData.forEach((row) => {
        contentMap[row.section_type] = row
      })
    }

    // Fetch categories
    const { data: categoriesData } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order")
      .limit(6)

    if (categoriesData) {
      categories = categoriesData
    }

    // Fetch featured products
    const { data: featuredData } = await supabase
      .from("products")
      .select(`
        *,
        categories ( id, name )
      `)
      .eq("is_featured", true)
      .eq("is_active", true)
      .limit(8)

    if (featuredData) {
      const ratings = await getProductRatings(supabase, featuredData.map((p) => p.id))
      featuredProducts = attachRatings(featuredData, ratings)
    }

    // Fetch new arrivals
    const { data: newData } = await supabase
      .from("products")
      .select(`
        *,
        categories ( id, name )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(9)

    if (newData) {
      const ratings = await getProductRatings(supabase, newData.map((p) => p.id))
      newProducts = attachRatings(newData, ratings)
    }
  } catch (error) {
    console.error("Error fetching homepage data:", error)
  }

  const statsRow = contentMap["stats"]
  const standardsRow = contentMap["standards"]
  const commitmentsRow = contentMap["commitments"]
  const ctaRow = contentMap["cta"]

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        {/* 1. Enhanced Hero with Floating Cards */}
        <EnhancedHeroSection />

        {/* 2. Animated Statistics */}
        <AnimatedStats
          title={statsRow?.title}
          description={statsRow?.description}
          statistics={statsRow?.metadata?.statistics}
        />

        {/* 2.5 Mobile App Quick Categories Bar */}
        <MobileAppQuickNav categories={categories} />

        {/* 3. Bento Grid Categories */}
        {categories.length > 0 && <BentoGridCategories categories={categories} />}

        {/* 4. Magnetic Product Grid - Featured */}
        {featuredProducts.length > 0 && (
          <MagneticProductGrid products={featuredProducts} title="Featured Products" />
        )}

        {/* 5. Standards & Split Feature Section */}
        <SplitFeatureSection
          badge={standardsRow?.badge_text}
          title={standardsRow?.title}
          description={standardsRow?.description}
          imageUrl={standardsRow?.primary_image_url}
          ctaText={standardsRow?.cta_primary_text}
          ctaUrl={standardsRow?.cta_primary_url}
          ratingValue={standardsRow?.metadata?.rating_badge?.value}
          ratingLabel={standardsRow?.metadata?.rating_badge?.label}
          deliveryValue={standardsRow?.metadata?.delivery_badge?.value}
          deliveryLabel={standardsRow?.metadata?.delivery_badge?.label}
          features={standardsRow?.metadata?.features}
        />

        {/* 6. Commitments / Why Choose Us */}
        <WhyChooseUs
          badge={commitmentsRow?.badge_text}
          title={commitmentsRow?.title}
          commitments={commitmentsRow?.metadata?.items}
        />

        {/* 7. Parallax Product Showcase - New Arrivals */}
        {newProducts.length > 0 && (
          <ParallaxProductShowcase products={newProducts} title="New Arrivals" />
        )}

        {/* 8. Marquee Testimonials */}
        <MarqueeTestimonials />

        {/* 9. Blog Section */}
        <BlogSection />

        {/* 10. Modern CTA */}
        <ModernCTA
          badge={ctaRow?.badge_text}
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
