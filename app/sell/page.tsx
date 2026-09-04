import Link from "next/link"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Button } from "@/components/ui/button"
import { Store, TrendingUp, ShieldCheck, BarChart3, Truck, CreditCard } from "lucide-react"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Sell as a Vendor",
  description:
    "Join as a vendor and start selling tech accessories on Nepal's leading marketplace. Your own storefront, simple order management, and fair commission.",
  alternates: { canonical: getCanonicalUrl("/sell") },
}

export default function SellPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="py-16 lg:py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-3">Sell with us</p>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-balance mb-6">
                Sell tech accessories to thousands of Nepali customers
              </h1>
              <p className="text-lg text-muted-foreground text-pretty leading-relaxed">
                Join Tech Accessories Nepal as a verified seller. Get your own storefront, manage orders from a
                dedicated dashboard, and reach customers across the country.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-8">
                <Button size="lg" asChild>
                  <Link href="/vendor/onboarding">Start Selling</Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/about">Learn More About Us</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="mb-10">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">How it works</h2>
              <p className="text-sm text-muted-foreground mt-2">Three steps to start selling</p>
            </div>

            <div className="grid sm:grid-cols-3 gap-8">
              {[
                { step: "01", title: "Apply to sell", text: "Submit your business details and documentation. We review every application to maintain marketplace quality." },
                { step: "02", title: "Set up your store", text: "Create your storefront with your brand logo, banner, and product listings. Add your delivery preferences." },
                { step: "03", title: "Start fulfilling", text: "Receive orders, manage inventory, and fulfill from your dashboard. Get paid directly to your account." },
              ].map((item) => (
                <div key={item.step} className="space-y-3">
                  <span className="text-xs font-mono text-muted-foreground">{item.step}</span>
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What You Get */}
        <section className="py-16 lg:py-20 bg-muted/30 border-y">
          <div className="container mx-auto px-4">
            <div className="mb-10">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">What you get</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Store, title: "Your own storefront", text: "A branded store page with your logo, banner, and full product catalog. Share it directly with your customers." },
                { icon: BarChart3, title: "Sales analytics", text: "Track views, orders, revenue, and customer trends from your vendor dashboard. Make data-driven decisions." },
                { icon: Truck, title: "Delivery flexibility", text: "Use your own delivery or our logistics partners. Set delivery areas, charges, and estimated times." },
                { icon: CreditCard, title: "Fair commission", text: "Transparent commission on each sale. No hidden listing fees. You only pay when you make a sale." },
                { icon: TrendingUp, title: "Growth support", text: "Featured placements, promotional tools, and visibility in search results for active and high-rated sellers." },
                { icon: ShieldCheck, title: "Seller protection", text: "Dispute resolution, secure payment processing, and seller support when you need it." },
              ].map((item) => (
                <div key={item.title} className="flex gap-4">
                  <div className="h-9 w-9 rounded-md bg-background border border-border flex items-center justify-center shrink-0">
                    <item.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold mb-1">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-3">Ready to get started?</h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                The application takes about 5 minutes. You will need your business registration documents
                and a valid phone number. We review applications within 2-3 business days.
              </p>
              <Button size="lg" asChild>
                <Link href="/vendor/onboarding">Apply to Sell</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
