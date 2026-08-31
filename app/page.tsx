import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { HomepageSections } from "@/components/homepage/homepage-sections"
import { getHomepageData } from "@/lib/catalog"
import type { Metadata } from "next"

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
  const sections = await getHomepageData()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1" id="main-content">
        <HomepageSections sections={sections} />
      </main>
      <Footer />
    </div>
  )
}