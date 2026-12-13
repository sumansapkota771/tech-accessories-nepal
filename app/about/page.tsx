export const revalidate = 600 // 10 minutes

import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Shield, Truck, Headphones, CreditCard, RotateCcw, MapPin, Phone, Mail } from "lucide-react"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Tech Accessories Nepal. Your trusted source for premium tech accessories with quality guaranteed, fast delivery, and competitive prices.",
  alternates: { canonical: getCanonicalUrl("/about") },
}

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="py-16 lg:py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-3">About Us</p>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-balance mb-6">
                Tech accessories for every Nepali
              </h1>
              <p className="text-lg text-muted-foreground text-pretty leading-relaxed">
                We started Tech Accessories Nepal because finding reliable, genuine tech accessories here was harder
                than it should be. We partner with brands and sellers you can trust, and deliver them to your doorstep
                anywhere in Nepal.
              </p>
            </div>
          </div>
        </section>

        {/* What We Do */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-16 items-start">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-6">What we do</h2>
                <div className="space-y-4 text-muted-foreground text-sm leading-relaxed">
                  <p>
                    Tech Accessories Nepal is a marketplace connecting verified sellers with customers across Nepal.
                    We focus on one thing: making sure you can find the right accessories for your devices at fair prices,
                    with delivery you can count on.
                  </p>
                  <p>
                    Every seller on our platform goes through a verification process. Every product is checked for quality
                    before it reaches you. And every order is backed by our return policy and customer support team.
                  </p>
                  <p>
                    Whether you need a charger, earbuds, a laptop stand, or a phone case, we work to make sure the
                    experience of finding and buying it is as straightforward as it should be.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">How it works</h2>
                <div className="space-y-5">
                  {[
                    { step: "01", title: "Verified sellers", text: "Every vendor is reviewed for business legitimacy, product authenticity, and fulfillment capability before joining." },
                    { step: "02", title: "Quality checked", text: "Products are reviewed to ensure accurate descriptions, genuine sourcing, and proper warranty documentation." },
                    { step: "03", title: "Delivered to you", text: "From Kathmandu to far-western Nepal, orders are shipped with tracking and delivered by trusted logistics partners." },
                  ].map((item) => (
                    <div key={item.step} className="flex gap-4">
                      <span className="text-xs font-mono text-muted-foreground mt-1 shrink-0">{item.step}</span>
                      <div>
                        <h3 className="text-sm font-semibold mb-1">{item.title}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What We Offer */}
        <section className="py-16 lg:py-20 bg-muted/30 border-y">
          <div className="container mx-auto px-4">
            <div className="mb-10">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">What you get</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Shield, title: "Genuine products", text: "Manufacturer-warranty backed accessories from authorized distributors and verified sellers." },
                { icon: Truck, title: "Fast Nepal-wide delivery", text: "Same-day delivery in Kathmandu Valley. 2-5 days for the rest of Nepal. Free on orders above Rs. 5,000." },
                { icon: Headphones, title: "Real customer support", text: "Our team is available by phone, email, and social media. We respond within hours, not days." },
                { icon: CreditCard, title: "Flexible payment", text: "Pay with Cash on Delivery, eSewa, Khalti, or bank transfer. Choose what works for you." },
                { icon: RotateCcw, title: "7-day returns", text: "Changed your mind? Return products within 7 days for a full refund or exchange." },
                { icon: MapPin, title: "Nepal-focused", text: "Built specifically for the Nepali market. Nepali Rupees, local delivery partners, and Nepali customer support." },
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

        {/* Contact */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-3">Get in touch</h2>
              <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
                Questions about an order, a product, or selling on our platform? We are here to help.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="border border-border rounded-lg p-5">
                  <h3 className="text-sm font-semibold mb-3">Customer Support</h3>
                  <ul className="space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground/60" />
                      +977-1-4567890
                    </li>
                    <li className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground/60" />
                      support@techaccessoriesnepal.com
                    </li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-3">Sun-Fri, 10 AM - 6 PM NPT</p>
                </div>

                <div className="border border-border rounded-lg p-5">
                  <h3 className="text-sm font-semibold mb-3">Business Inquiries</h3>
                  <ul className="space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground/60" />
                      +977-1-4567891
                    </li>
                    <li className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground/60" />
                      business@techaccessoriesnepal.com
                    </li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-3">Partnerships & wholesale inquiries</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
