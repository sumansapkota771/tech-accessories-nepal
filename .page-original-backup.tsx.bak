import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HeroSection } from "@/components/sections/hero-section"
import { TrustStrip } from "@/components/sections/trust-strip"
import { CategoriesSection } from "@/components/sections/categories-section"
import { FeaturedProducts } from "@/components/sections/featured-products"
import { StorytellingSection } from "@/components/sections/storytelling-section"
import { DealsSection } from "@/components/sections/deals-section"
import { BestSellers } from "@/components/sections/best-sellers"
import { NewArrivals } from "@/components/sections/new-arrivals"
import { WhyChooseUs } from "@/components/sections/why-choose-us"
import { BlogSection } from "@/components/sections/blog-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tech Accessories Nepal — Chargers, Cables, Audio & More",
  description:
    "Chargers, cables, audio and tech accessories from verified distributors. Fast delivery across Nepal, cash on delivery, and authentic manufacturer warranty.",
  openGraph: {
    title: "Tech Accessories Nepal — Chargers, Cables, Audio & More",
    description:
      "Chargers, cables, audio and tech accessories from verified distributors. Nationwide delivery, authentic products.",
  },
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        {/* 1. Hero — immediate product storytelling */}
        <HeroSection />

        {/* 2. Trust strip — compact, inline, no cards */}
        <TrustStrip />

        {/* 3. Category discovery — asymmetric editorial grid */}
        <CategoriesSection />

        {/* 4. Featured products — 4-col grid */}
        <FeaturedProducts />

        {/* 5. Why we're different — editorial split, not cards */}
        <StorytellingSection />

        {/* 6. Deals — horizontal scroll rail */}
        <DealsSection />

        {/* 7. Best sellers — ranked horizontal rail */}
        <BestSellers />

        {/* 8. New arrivals — grid (intentional variation: rail → rail → grid) */}
        <NewArrivals />

        {/* 9. Commitments — definition table, not icon cards */}
        <WhyChooseUs />

        {/* 10. Blog — editorial featured + secondary posts */}
        <BlogSection />
      </main>
      <Footer />
    </div>
  )
}
