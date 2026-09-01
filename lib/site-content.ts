import { createClient } from "@/lib/supabase/server"
import { IS_MOCK } from "@/lib/data-source"
import type {
  FooterContent,
  FooterColumn,
  PromoBarContent,
  TestimonialBandContent,
  TrustStripContent,
  TrustStripItem,
} from "@/lib/types"

/** section_type rows in `homepage_content` that drive component-level content. */
export const SITE_CONTENT_TYPES = ["promo_bar", "trust_strip", "testimonials", "footer"] as const
export type SiteContentType = (typeof SITE_CONTENT_TYPES)[number]

/** section_type values that can be created on the homepage. */
export const HOMEPAGE_SECTION_TYPES = [
  "hero",
  "category_discovery",
  "best_sellers",
  "trending",
  "popular_category",
  "popular_brand",
  "deals",
  "new_arrivals",
  "student_maker",
  "articles",
  "testimonials",
  "trust",
  "cta",
  "stats",
] as const
export type HomepageSectionType = (typeof HOMEPAGE_SECTION_TYPES)[number]

interface SiteContentRow {
  section_type: string
  title: string | null
  subtitle: string | null
  description: string | null
  badge_text: string | null
  metadata: Record<string, unknown> | null
  is_active: boolean
}

const DEFAULT_PROMO: PromoBarContent = {
  is_active: true,
  text: "Free delivery over Rs. 5,000 · Cash on delivery nationwide",
  url: null,
}

const DEFAULT_TRUST: TrustStripContent = {
  is_active: true,
  items: [
    { emoji: "💳", label: "Cash on Delivery", detail: "All 77 districts" },
    { emoji: "⚡", label: "eSewa & Khalti", detail: "Instant checkout" },
    { emoji: "↩️", label: "7-Day Returns", detail: "No questions asked" },
    { emoji: "✓", label: "Authentic Products", detail: "Verified distributors" },
    { emoji: "📞", label: "Nepal Support", detail: "Sun–Fri, 10 AM–6 PM" },
  ],
}

const DEFAULT_TESTIMONIALS: TestimonialBandContent = {
  is_active: true,
  eyebrow: "Customer Feedback",
  heading: "Verified customer reviews",
  description: null,
  show_link: true,
  link_label: "Shop & leave a review →",
  link_url: "/products",
}

const DEFAULT_FOOTER: FooterContent = {
  is_active: true,
  brand_blurb:
    "Premium tech accessories from verified distributors. Delivered across Nepal with authentic manufacturer warranty.",
  contact: {
    phone: "+977-1-4567890",
    phone_hours: "Sun–Fri, 10 AM–6 PM NPT",
    email: "support@techaccessoriesnepal.com",
    address: "Kathmandu, Nepal",
  },
  columns: [
    {
      title: "Shop",
      links: [
        { label: "All Products", href: "/products" },
        { label: "Featured", href: "/featured" },
        { label: "Categories", href: "/categories" },
        { label: "New Arrivals", href: "/products?sort=newest" },
        { label: "Deals", href: "/products?sort=discount" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "My Orders", href: "/account/orders" },
        { label: "Wishlist", href: "/account/wishlist" },
        { label: "My Account", href: "/account" },
        { label: "Become a Seller", href: "/sell" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Us", href: "/about" },
        { label: "Journal", href: "/blog" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
        { label: "Returns & Exchanges", href: "/returns" },
      ],
    },
  ],
  payment_methods: ["COD", "eSewa", "Khalti", "Bank Transfer"],
  bottom_note: null,
}

async function loadRows(types: readonly string[]): Promise<Map<string, SiteContentRow>> {
  const map = new Map<string, SiteContentRow>()
  if (IS_MOCK) return map

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("homepage_content")
      .select("section_type, title, subtitle, description, badge_text, metadata, is_active")
      .in("section_type", [...types])
    for (const row of data ?? []) {
      map.set(row.section_type, {
        section_type: row.section_type,
        title: row.title,
        subtitle: row.subtitle,
        description: row.description,
        badge_text: row.badge_text,
        metadata: row.metadata ?? null,
        is_active: row.is_active ?? true,
      })
    }
  } catch {
    // non-fatal — callers fall back to defaults
  }

  return map
}

const asMeta = (row: SiteContentRow | undefined): Record<string, unknown> => row?.metadata ?? {}

// ---------------------------------------------------------------------------
// Announcement / promo bar
// ---------------------------------------------------------------------------

export async function getPromoBarContent(): Promise<PromoBarContent> {
  const rows = await loadRows(["promo_bar"])
  const row = rows.get("promo_bar")
  if (!row) return DEFAULT_PROMO
  const meta = asMeta(row)
  return {
    is_active: row.is_active,
    text: row.is_active ? ((meta.text as string) || DEFAULT_PROMO.text) : "",
    url: row.is_active ? ((meta.url as string) || null) : null,
  }
}

// ---------------------------------------------------------------------------
// Trust strip
// ---------------------------------------------------------------------------

export async function getTrustStripContent(): Promise<TrustStripContent> {
  const rows = await loadRows(["trust_strip"])
  const row = rows.get("trust_strip")
  if (!row || row.is_active === false) return DEFAULT_TRUST
  const meta = asMeta(row)
  const items = Array.isArray(meta.items) ? (meta.items as TrustStripItem[]) : []
  return {
    is_active: row.is_active,
    items: items.length > 0 ? items : DEFAULT_TRUST.items,
  }
}

// ---------------------------------------------------------------------------
// Testimonials band
// ---------------------------------------------------------------------------

export async function getTestimonialsContent(): Promise<TestimonialBandContent> {
  const rows = await loadRows(["testimonials"])
  const row = rows.get("testimonials")
  if (!row || row.is_active === false) return DEFAULT_TESTIMONIALS
  const meta = asMeta(row)
  return {
    is_active: row.is_active,
    eyebrow: (meta.eyebrow as string) || DEFAULT_TESTIMONIALS.eyebrow,
    heading: row.title || DEFAULT_TESTIMONIALS.heading,
    description: (meta.description as string | null) ?? row.description ?? DEFAULT_TESTIMONIALS.description,
    show_link: meta.show_link !== false,
    link_label: (meta.link_label as string) || DEFAULT_TESTIMONIALS.link_label,
    link_url: (meta.link_url as string) || DEFAULT_TESTIMONIALS.link_url,
  }
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

export async function getFooterContent(): Promise<FooterContent> {
  const rows = await loadRows(["footer"])
  const row = rows.get("footer")
  if (!row || row.is_active === false) return DEFAULT_FOOTER
  const meta = asMeta(row)

  const columns = Array.isArray(meta.columns)
    ? (meta.columns as FooterColumn[]).filter((c) => c.title && Array.isArray(c.links))
    : []
  const contact = (meta.contact ?? {}) as Partial<FooterContent["contact"]>

  return {
    is_active: row.is_active,
    brand_blurb: (meta.brand_blurb as string) || DEFAULT_FOOTER.brand_blurb,
    contact: {
      phone: contact.phone || DEFAULT_FOOTER.contact.phone,
      phone_hours: contact.phone_hours || DEFAULT_FOOTER.contact.phone_hours,
      email: contact.email || DEFAULT_FOOTER.contact.email,
      address: contact.address || DEFAULT_FOOTER.contact.address,
    },
    columns: columns.length > 0 ? columns : DEFAULT_FOOTER.columns,
    payment_methods: Array.isArray(meta.payment_methods) && meta.payment_methods.length > 0
      ? (meta.payment_methods as string[])
      : DEFAULT_FOOTER.payment_methods,
    bottom_note: (meta.bottom_note as string | null) ?? DEFAULT_FOOTER.bottom_note,
  }
}