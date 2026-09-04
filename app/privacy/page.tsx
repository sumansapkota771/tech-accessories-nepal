import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"
import { Shield, Lock, Eye, ArrowLeft } from "lucide-react"
import Link from "next/link"

export const revalidate = 300 // 5 minutes cache

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how Tech Accessories Nepal protects, collects, and handles your personal data.",
  alternates: { canonical: getCanonicalUrl("/privacy") },
}

const DEFAULT_PRIVACY = {
  title: "Privacy Policy",
  subtitle: "How we protect and manage your personal data at Tech Accessories Nepal",
  description:
    "We respect your privacy and are committed to safeguarding your personal data in accordance with Nepal laws and modern digital security best practices.",
  last_updated: "2026-08-28",
  sections: [
    {
      heading: "1. Information We Collect",
      content:
        "We collect information you provide directly to us when you create an account, make a purchase, apply as a vendor, or communicate with our support team. This includes your name, email address, phone number, shipping and delivery address, and payment confirmation details.",
    },
    {
      heading: "2. How We Use Your Information",
      content:
        "Your personal data is used exclusively to fulfill orders, process payments via eSewa, Khalti, or Cash on Delivery, coordinate express shipping across Nepal, provide order status updates, prevent fraudulent transactions, and improve customer support.",
    },
    {
      heading: "3. Data Security and Sharing",
      content:
        "We do not sell, rent, or trade your personal information. We only share necessary delivery details with our verified logistics partners to ensure prompt package dispatch to your address. All payment processing is securely encrypted.",
    },
    {
      heading: "4. Your Rights and Preferences",
      content:
        "You have the right to access, update, or request deletion of your personal account data at any time through your account settings or by contacting our Kathmandu support team at support@techaccessoriesnepal.com.",
    },
  ],
}

export default async function PrivacyPage() {
  let policy = DEFAULT_PRIVACY

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "privacy")
      .eq("is_active", true)
      .maybeSingle()

    if (data) {
      policy = {
        title: data.title || DEFAULT_PRIVACY.title,
        subtitle: data.subtitle || DEFAULT_PRIVACY.subtitle,
        description: data.description || DEFAULT_PRIVACY.description,
        last_updated: data.metadata?.last_updated || DEFAULT_PRIVACY.last_updated,
        sections: data.metadata?.sections || DEFAULT_PRIVACY.sections,
      }
    }
  } catch (error) {
    console.error("Error fetching privacy policy:", error)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1 py-12 lg:py-20">
        <div className="shell max-w-4xl mx-auto">
          {/* Breadcrumb & Navigation */}
          <div className="mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Storefront
            </Link>
          </div>

          {/* Header Banner */}
          <div className="border-b border-[var(--rule)] pb-8 mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--brand-green)]/10 border border-[var(--brand-green)]/20 text-xs font-semibold text-[var(--brand-green)] mb-4">
              <Lock className="h-3.5 w-3.5" />
              <span>Data Protection & Transparency</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {policy.title}
            </h1>
            <p className="text-lg text-[var(--ink-2)] max-w-2xl leading-relaxed mb-4">
              {policy.description}
            </p>
            <p className="text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
              Last Updated: {policy.last_updated}
            </p>
          </div>

          {/* Policy Clauses */}
          <div className="space-y-8">
            {policy.sections.map((sec, idx) => (
              <section key={idx} className="p-6 rounded-2xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-3">
                <h2 className="text-xl font-bold text-[var(--ink)] tracking-tight flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary shrink-0" />
                  {sec.heading}
                </h2>
                <p className="text-base text-[var(--ink-2)] leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </section>
            ))}
          </div>

          {/* Contact / Inquiries Box */}
          <div className="mt-12 p-6 rounded-2xl border border-[var(--rule)] bg-card text-card-foreground">
            <h3 className="text-base font-semibold mb-1 flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" /> Questions regarding your data?
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              If you have any questions or requests regarding our privacy standards or wish to request data erasure, email our privacy team at{" "}
              <a href="mailto:support@techaccessoriesnepal.com" className="text-primary underline">
                support@techaccessoriesnepal.com
              </a>.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
