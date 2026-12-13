import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"
import { RotateCcw, ShieldCheck, ArrowLeft, Clock } from "lucide-react"
import Link from "next/link"

export const revalidate = 300 // 5 minutes cache

export const metadata: Metadata = {
  title: "Returns & Refund Policy",
  description: "Comprehensive 7-day inspection and return guidelines for authentic tech accessories.",
  alternates: { canonical: getCanonicalUrl("/returns") },
}

const DEFAULT_RETURNS = {
  title: "Returns & Refund Policy",
  subtitle: "Simple, transparent 7-day inspection and return guidelines",
  description:
    "Our return and exchange process is engineered for peace of mind. We stand behind the authenticity and quality of every product we ship.",
  last_updated: "2026-08-28",
  sections: [
    {
      heading: "1. 7-Day Return Window",
      content:
        "You have 7 full calendar days from the date of delivery to inspect your accessory and initiate a return or exchange request.",
    },
    {
      heading: "2. Return Eligibility Criteria",
      content:
        "Items must be returned in original condition with intact packaging, all included cables, accessories, manuals, and warranty cards. Products exhibiting physical damage, liquid ingress, or intentional tampering are ineligible.",
    },
    {
      heading: "3. Defective or Incorrect Items",
      content:
        "If an item arrives defective or does not match your order specifications, we will provide a complimentary courier pickup and immediate replacement dispatch or full refund.",
    },
    {
      heading: "4. Refund Processing Timeline",
      content:
        "Once the returned product is inspected and verified at our Kathmandu facility, refunds are processed within 24–48 hours directly to your eSewa, Khalti wallet, or bank account.",
    },
    {
      heading: "5. How to Initiate a Return",
      content:
        'Navigate to My Orders > Order Details in your account dashboard, click "Request Return / Support", or reach out directly to support@techaccessoriesnepal.com or +977-1-4567890.',
    },
  ],
}

export default async function ReturnsPage() {
  let policy = DEFAULT_RETURNS

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "returns")
      .eq("is_active", true)
      .maybeSingle()

    if (data) {
      policy = {
        title: data.title || DEFAULT_RETURNS.title,
        subtitle: data.subtitle || DEFAULT_RETURNS.subtitle,
        description: data.description || DEFAULT_RETURNS.description,
        last_updated: data.metadata?.last_updated || DEFAULT_RETURNS.last_updated,
        sections: data.metadata?.sections || DEFAULT_RETURNS.sections,
      }
    }
  } catch (error) {
    console.error("Error fetching returns policy:", error)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1 py-12 lg:py-20">
        <div className="shell max-w-4xl mx-auto">
          {/* Breadcrumb */}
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
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Hassle-Free 7-Day Window</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {policy.title}
            </h1>
            <p className="text-lg text-[var(--ink-2)] max-w-2xl leading-relaxed mb-4">
              {policy.description}
            </p>
            <p className="text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Last Updated: {policy.last_updated}
            </p>
          </div>

          {/* Clauses */}
          <div className="space-y-8">
            {policy.sections.map((sec, idx) => (
              <section key={idx} className="p-6 rounded-2xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-3">
                <h2 className="text-xl font-bold text-[var(--ink)] tracking-tight flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
                  {sec.heading}
                </h2>
                <p className="text-base text-[var(--ink-2)] leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </section>
            ))}
          </div>

          {/* Action Box */}
          <div className="mt-12 p-6 rounded-2xl border border-[var(--rule)] bg-card text-card-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold mb-1">Need to request an inspection or return?</h3>
              <p className="text-sm text-muted-foreground">
                Visit your account order history or chat with our Kathmandu support desk.
              </p>
            </div>
            <Link
              href="/account/orders"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shrink-0"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
