import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"
import { FileText, CheckCircle2, ArrowLeft } from "lucide-react"
import Link from "next/link"

export const revalidate = 300 // 5 minutes cache

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing use, orders, warranties, and transactions at Tech Accessories Nepal.",
  alternates: { canonical: getCanonicalUrl("/terms") },
}

const DEFAULT_TERMS = {
  title: "Terms of Service",
  subtitle: "Terms governing the use of Tech Accessories Nepal platform and services",
  description:
    "By accessing or purchasing from Tech Accessories Nepal, you agree to comply with these terms, conditions, and store policies.",
  last_updated: "2026-08-28",
  sections: [
    {
      heading: "1. Platform Use & Account Registration",
      content:
        "You must provide accurate, current, and complete information during registration. You are responsible for safeguarding your login credentials and for all activities that occur under your account.",
    },
    {
      heading: "2. Product Sourcing & Genuine Warranty",
      content:
        "All items listed on Tech Accessories Nepal are sourced from authorized distributors and verified sellers. Each product is backed by its respective manufacturer warranty and serial verification.",
    },
    {
      heading: "3. Orders, Pricing & Payments",
      content:
        "Prices are listed in Nepalese Rupees (NPR) and include applicable taxes unless specified otherwise. We accept Cash on Delivery (COD), eSewa, Khalti, and direct bank transfers. We reserve the right to verify or cancel orders in cases of pricing discrepancies or suspected fraud.",
    },
    {
      heading: "4. Shipping & Delivery Timeline",
      content:
        "Kathmandu Valley orders are dispatched same-day or next-day. Nationwide deliveries across all 77 districts typically arrive within 2–5 business days depending on geography.",
    },
    {
      heading: "5. Vendor Obligations",
      content:
        "Approved vendors must maintain authentic inventory, honor platform warranty and return terms, and adhere to strict quality control guidelines.",
    },
  ],
}

export default async function TermsPage() {
  let policy = DEFAULT_TERMS

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "terms")
      .eq("is_active", true)
      .maybeSingle()

    if (data) {
      policy = {
        title: data.title || DEFAULT_TERMS.title,
        subtitle: data.subtitle || DEFAULT_TERMS.subtitle,
        description: data.description || DEFAULT_TERMS.description,
        last_updated: data.metadata?.last_updated || DEFAULT_TERMS.last_updated,
        sections: data.metadata?.sections || DEFAULT_TERMS.sections,
      }
    }
  } catch (error) {
    console.error("Error fetching terms:", error)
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--signal)]/10 border border-[var(--signal)]/20 text-xs font-semibold text-[var(--signal)] mb-4">
              <FileText className="h-3.5 w-3.5" />
              <span>Platform Legal Terms & Agreement</span>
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

          {/* Clauses */}
          <div className="space-y-8">
            {policy.sections.map((sec, idx) => (
              <section key={idx} className="p-6 rounded-2xl bg-[var(--paper-sunk)] border border-[var(--rule)] space-y-3">
                <h2 className="text-xl font-bold text-[var(--ink)] tracking-tight flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                  {sec.heading}
                </h2>
                <p className="text-base text-[var(--ink-2)] leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </section>
            ))}
          </div>

          {/* Support footnote */}
          <div className="mt-12 p-6 rounded-2xl border border-[var(--rule)] bg-card text-card-foreground">
            <h3 className="text-base font-semibold mb-1">Questions regarding store policies?</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Reach our customer operations team via{" "}
              <a href="mailto:support@techaccessoriesnepal.com" className="text-primary underline">
                support@techaccessoriesnepal.com
              </a>{" "}
              or call +977-1-4567890.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
