"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import {
  getSiteContent,
  updateSiteContent,
  type SiteContentRow,
} from "@/lib/actions/site-content"
import type { SiteContentType } from "@/lib/site-content"
import type {
  FooterColumn,
  FooterContact,
  FooterLink,
  PromoBarContent,
  TestimonialBandContent,
  TrustStripContent,
  TrustStripItem,
} from "@/lib/types"
import { Megaphone, ThumbsUp, MessageSquareQuote, PanelBottom, Save, Plus, Trash2, Eye } from "lucide-react"

interface EditorProps {
  row: SiteContentRow | undefined
  onSaved: () => void
}

function useSiteContent() {
  const [rows, setRows] = useState<SiteContentRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const load = async () => {
    setIsLoading(true)
    const res = await getSiteContent()
    if (res.success) setRows(res.rows)
    else toast({ title: "Error", description: res.error, variant: "destructive" })
    setIsLoading(false)
  }

  useEffect(() => {
    let mounted = true
    getSiteContent().then((res) => {
      if (!mounted) return
      if (res.success) setRows(res.rows)
      else toast({ title: "Error", description: res.error, variant: "destructive" })
      setIsLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  const save = async (type: SiteContentType, payload: Record<string, unknown>) => {
    setIsSaving(true)
    const res = await updateSiteContent(type, payload)
    setIsSaving(false)
    if (res.success) {
      toast({ title: "Saved", description: "Storefront content updated." })
      await load()
    } else {
      toast({ title: "Error", description: res.error || "Failed to save", variant: "destructive" })
    }
    return res.success
  }

  return { rows, isLoading, isSaving, save }
}

function SaveBar({
  isSaving,
  onSave,
  title,
  hint,
  icon,
}: {
  isSaving: boolean
  onSave: () => void
  title: string
  hint: string
  icon: React.ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
      <div>
        <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">{icon}{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <a href="/" target="_blank" className="inline-flex items-center gap-1.5">
            <Eye className="h-4 w-4" /> Live Preview
          </a>
        </Button>
        <Button onClick={onSave} disabled={isSaving} size="sm">
          <Save className="h-4 w-4 mr-1.5" />
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  )
}

// ============================================================
// Announcement / Promo bar
// ============================================================

const DEFAULT_PROMO: PromoBarContent = {
  is_active: true,
  text: "Free delivery over Rs. 5,000 · Cash on delivery nationwide",
  url: null,
}

export function PromoBarManager() {
  const { rows, isLoading, isSaving, save } = useSiteContent()
  const row = rows.find((r) => r.section_type === "promo_bar")
  const [content, setContent] = useState<PromoBarContent>(DEFAULT_PROMO)

  useEffect(() => {
    if (!row) return
    const meta = row.metadata ?? {}
    setContent({
      is_active: row.is_active,
      text: (meta.text as string) || DEFAULT_PROMO.text,
      url: (meta.url as string) || null,
    })
  }, [row])

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading announcement...</div>

  const handleSave = () =>
    save("promo_bar", { metadata: { text: content.text, url: content.url }, is_active: content.is_active })

  return (
    <div className="space-y-4">
      <SaveBar isSaving={isSaving} onSave={handleSave} title="Site Announcement" hint="The slim bar shown above the header on every page." icon={<Megaphone className="h-5 w-5 text-[var(--signal)]" />} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4 text-[var(--signal)]" /> Announcement Settings</CardTitle>
          <CardDescription>Leave the text empty or toggle off to remove the bar.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="promo-active"
              checked={content.is_active}
              onChange={(e) => setContent({ ...content, is_active: e.target.checked })}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <Label htmlFor="promo-active">Show announcement bar</Label>
          </div>
          <div>
            <Label>Announcement Text</Label>
            <Input
              value={content.text}
              onChange={(e) => setContent({ ...content, text: e.target.value })}
              placeholder="Free delivery over Rs. 5,000 · Cash on delivery nationwide"
            />
          </div>
          <div>
            <Label>Link (optional)</Label>
            <Input
              value={content.url ?? ""}
              onChange={(e) => setContent({ ...content, url: e.target.value || null })}
              placeholder="/deals"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// Trust strip
// ============================================================

const DEFAULT_TRUST_ITEMS: TrustStripItem[] = [
  { emoji: "💳", label: "Cash on Delivery", detail: "All 77 districts" },
  { emoji: "⚡", label: "eSewa & Khalti", detail: "Instant checkout" },
  { emoji: "↩️", label: "7-Day Returns", detail: "No questions asked" },
  { emoji: "✓", label: "Authentic Products", detail: "Verified distributors" },
  { emoji: "📞", label: "Nepal Support", detail: "Sun–Fri, 10 AM–6 PM" },
]

export function TrustStripManager() {
  const { rows, isLoading, isSaving, save } = useSiteContent()
  const row = rows.find((r) => r.section_type === "trust_strip")
  const [content, setContent] = useState<TrustStripContent>({ is_active: true, items: DEFAULT_TRUST_ITEMS })

  useEffect(() => {
    if (!row) return
    const meta = row.metadata ?? {}
    const items = Array.isArray(meta.items) ? (meta.items as TrustStripItem[]) : DEFAULT_TRUST_ITEMS
    setContent({ is_active: row.is_active, items: items.length ? items : DEFAULT_TRUST_ITEMS })
  }, [row])

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading trust strip...</div>

  const updateItem = (idx: number, field: keyof TrustStripItem, val: string) => {
    const next = content.items.map((it, i) => (i === idx ? { ...it, [field]: val } : it))
    setContent({ ...content, items: next })
  }

  const handleSave = () =>
    save("trust_strip", { metadata: { items: content.items }, is_active: content.is_active })

  return (
    <div className="space-y-4">
      <SaveBar isSaving={isSaving} onSave={handleSave} title="Trust Strip" hint="The four-to-five benefit rows shown under the hero." icon={<ThumbsUp className="h-5 w-5 text-[var(--signal)]" />} />
      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2"><ThumbsUp className="h-4 w-4 text-[var(--signal)]" /> Benefit Items</CardTitle>
            <CardDescription>Emoji, headline and one-line detail per benefit.</CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={content.is_active}
                onChange={(e) => setContent({ ...content, is_active: e.target.checked })}
                className="h-4 w-4 accent-[var(--signal)]"
              />
              Show
            </label>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {content.items.map((item, idx) => (
            <div key={idx} className="grid sm:grid-cols-[64px_1fr_1fr_40px] gap-3 items-center rounded-sm border border-[var(--rule)] p-3 bg-muted/30">
              <Input
                value={item.emoji}
                onChange={(e) => updateItem(idx, "emoji", e.target.value)}
                placeholder="Emoji"
                className="h-9 text-center"
              />
              <Input
                value={item.label}
                onChange={(e) => updateItem(idx, "label", e.target.value)}
                placeholder="Cash on Delivery"
                className="h-9"
              />
              <Input
                value={item.detail}
                onChange={(e) => updateItem(idx, "detail", e.target.value)}
                placeholder="All 77 districts"
                className="h-9"
              />
              <Button
                size="icon"
                variant="ghost"
                className="text-destructive h-9 w-9"
                onClick={() => setContent({ ...content, items: content.items.filter((_, i) => i !== idx) })}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setContent({ ...content, items: [...content.items, { emoji: "✨", label: "New Benefit", detail: "Detail" }] })}
          >
            <Plus className="h-4 w-4 mr-1" /> Add Benefit
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// Testimonials band
// ============================================================

const DEFAULT_TESTIMONIALS: TestimonialBandContent = {
  is_active: true,
  eyebrow: "Customer Feedback",
  heading: "Verified customer reviews",
  description: null,
  show_link: true,
  link_label: "Shop & leave a review →",
  link_url: "/products",
}

export function TestimonialsManager() {
  const { rows, isLoading, isSaving, save } = useSiteContent()
  const row = rows.find((r) => r.section_type === "testimonials")
  const [content, setContent] = useState<TestimonialBandContent>(DEFAULT_TESTIMONIALS)

  useEffect(() => {
    if (!row) return
    const meta = row.metadata ?? {}
    setContent({
      is_active: row.is_active,
      eyebrow: (meta.eyebrow as string) || DEFAULT_TESTIMONIALS.eyebrow,
      heading: row.title || DEFAULT_TESTIMONIALS.heading,
      description: (meta.description as string | null) ?? row.description ?? DEFAULT_TESTIMONIALS.description,
      show_link: meta.show_link !== false,
      link_label: (meta.link_label as string) || DEFAULT_TESTIMONIALS.link_label,
      link_url: (meta.link_url as string) || DEFAULT_TESTIMONIALS.link_url,
    })
  }, [row])

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading testimonials...</div>

  const handleSave = () =>
    save("testimonials", {
      title: content.heading,
      description: content.description,
      metadata: {
        eyebrow: content.eyebrow,
        description: content.description,
        show_link: content.show_link,
        link_label: content.link_label,
        link_url: content.link_url,
      },
      is_active: content.is_active,
    })

  return (
    <div className="space-y-4">
      <SaveBar isSaving={isSaving} onSave={handleSave} title="Testimonials Band" hint="Heading and link of the verified reviews section. Reviews themselves come from the database." icon={<MessageSquareQuote className="h-5 w-5 text-[var(--signal)]" />} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessageSquareQuote className="h-4 w-4 text-[var(--signal)]" /> Band Settings</CardTitle>
          <CardDescription>The reviews grid content is dynamic; customize its heading and CTA.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="testi-active"
              checked={content.is_active}
              onChange={(e) => setContent({ ...content, is_active: e.target.checked })}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <Label htmlFor="testi-active">Show testimonials section</Label>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Eyebrow</Label>
              <Input value={content.eyebrow} onChange={(e) => setContent({ ...content, eyebrow: e.target.value })} placeholder="Customer Feedback" />
            </div>
            <div>
              <Label>Heading</Label>
              <Input value={content.heading} onChange={(e) => setContent({ ...content, heading: e.target.value })} placeholder="Verified customer reviews" />
            </div>
          </div>
          <div>
            <Label>Description (optional)</Label>
            <Textarea value={content.description ?? ""} onChange={(e) => setContent({ ...content, description: e.target.value || null })} rows={2} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div>
              <Label>Link Label</Label>
              <Input value={content.link_label} onChange={(e) => setContent({ ...content, link_label: e.target.value })} placeholder="Shop & leave a review →" />
            </div>
            <div>
              <Label>Link URL</Label>
              <Input value={content.link_url} onChange={(e) => setContent({ ...content, link_url: e.target.value })} placeholder="/products" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="testi-link"
              checked={content.show_link}
              onChange={(e) => setContent({ ...content, show_link: e.target.checked })}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <Label htmlFor="testi-link">Show "shop & leave a review" link</Label>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// Footer
// ============================================================

const DEFAULT_FOOTER_META = {
  brand_blurb:
    "Premium tech accessories from verified distributors. Delivered across Nepal with authentic manufacturer warranty.",
  contact: { phone: "+977-1-4567890", phone_hours: "Sun–Fri, 10 AM–6 PM NPT", email: "support@techaccessoriesnepal.com", address: "Kathmandu, Nepal" } as FooterContact,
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
        { label: "Journal", href: "/tech-articles" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
        { label: "Returns & Exchanges", href: "/returns" },
      ],
    },
  ] as FooterColumn[],
  payment_methods: ["COD", "eSewa", "Khalti", "Bank Transfer"],
}

interface FooterEditorState {
  is_active: boolean
  brand_blurb: string
  contact: FooterContact
  columns: FooterColumn[]
  payment_methods: string[]
  bottom_note: string | null
}

const emptyFooterState = (): FooterEditorState => ({
  is_active: true,
  brand_blurb: DEFAULT_FOOTER_META.brand_blurb,
  contact: { ...DEFAULT_FOOTER_META.contact },
  columns: DEFAULT_FOOTER_META.columns.map((c) => ({ title: c.title, links: [...c.links] })),
  payment_methods: [...DEFAULT_FOOTER_META.payment_methods],
  bottom_note: null,
})

export function FooterManager() {
  const { rows, isLoading, isSaving, save } = useSiteContent()
  const row = rows.find((r) => r.section_type === "footer")
  const [content, setContent] = useState<FooterEditorState>(emptyFooterState())

  useEffect(() => {
    if (!row) return
    const meta = row.metadata ?? {}
    const columns = Array.isArray(meta.columns) ? (meta.columns as FooterColumn[]) : DEFAULT_FOOTER_META.columns
    const contact = (meta.contact ?? {}) as Partial<FooterContact>
    setContent({
      is_active: row.is_active,
      brand_blurb: (meta.brand_blurb as string) || DEFAULT_FOOTER_META.brand_blurb,
      contact: {
        phone: contact.phone || DEFAULT_FOOTER_META.contact.phone,
        phone_hours: contact.phone_hours || DEFAULT_FOOTER_META.contact.phone_hours,
        email: contact.email || DEFAULT_FOOTER_META.contact.email,
        address: contact.address || DEFAULT_FOOTER_META.contact.address,
      },
      columns: columns.length ? columns.map((c) => ({ title: c.title, links: [...(c.links ?? [])] })) : DEFAULT_FOOTER_META.columns,
      payment_methods: Array.isArray(meta.payment_methods) && meta.payment_methods.length ? (meta.payment_methods as string[]) : DEFAULT_FOOTER_META.payment_methods,
      bottom_note: ((meta.bottom_note as string | null) ?? null),
    })
  }, [row])

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading footer...</div>

  const handleSave = () =>
    save("footer", {
      metadata: {
        brand_blurb: content.brand_blurb,
        contact: content.contact,
        columns: content.columns,
        payment_methods: content.payment_methods,
        bottom_note: content.bottom_note,
      },
      is_active: content.is_active,
    })

  const updateColumn = (colIdx: number, idx: number, field: keyof FooterLink, val: string) => {
    const next = [...content.columns]
    next[colIdx].links[idx] = { ...next[colIdx].links[idx], [field]: val }
    setContent({ ...content, columns: next })
  }
  const addLink = (colIdx: number) => {
    const next = [...content.columns]
    next[colIdx].links = [...next[colIdx].links, { label: "New link", href: "/products" }]
    setContent({ ...content, columns: next })
  }
  const removeLink = (colIdx: number, idx: number) => {
    const next = [...content.columns]
    next[colIdx].links = next[colIdx].links.filter((_, i) => i !== idx)
    setContent({ ...content, columns: next })
  }
  const addColumn = () => {
    setContent({ ...content, columns: [...content.columns, { title: "New Column", links: [{ label: "All Products", href: "/products" }] }] })
  }
  const removeColumn = (colIdx: number) => {
    setContent({ ...content, columns: content.columns.filter((_, i) => i !== colIdx) })
  }

  return (
    <div className="space-y-4">
      <SaveBar isSaving={isSaving} onSave={handleSave} title="Footer" hint="Brand blurb, contact details, link columns and payment methods." icon={<PanelBottom className="h-5 w-5 text-[var(--signal)]" />} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PanelBottom className="h-4 w-4 text-[var(--signal)]" /> Footer Content</CardTitle>
          <CardDescription>The newsletter column is always present — its form and copy stay fixed.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="footer-active"
              checked={content.is_active}
              onChange={(e) => setContent({ ...content, is_active: e.target.checked })}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <Label htmlFor="footer-active">Show footer</Label>
          </div>

          <div>
            <Label>Brand Blurb</Label>
            <Textarea
              value={content.brand_blurb}
              onChange={(e) => setContent({ ...content, brand_blurb: e.target.value })}
              rows={2}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Phone</Label>
              <Input value={content.contact.phone} onChange={(e) => setContent({ ...content, contact: { ...content.contact, phone: e.target.value } })} />
            </div>
            <div>
              <Label>Phone Hours</Label>
              <Input value={content.contact.phone_hours} onChange={(e) => setContent({ ...content, contact: { ...content.contact, phone_hours: e.target.value } })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input value={content.contact.email} onChange={(e) => setContent({ ...content, contact: { ...content.contact, email: e.target.value } })} />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={content.contact.address} onChange={(e) => setContent({ ...content, contact: { ...content.contact, address: e.target.value } })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Payment Methods</Label>
            <div className="flex flex-wrap gap-2">
              {content.payment_methods.map((method, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input value={method} onChange={(e) => {
                    const next = [...content.payment_methods]
                    next[idx] = e.target.value
                    setContent({ ...content, payment_methods: next })
                  }} className="h-8 w-36 text-xs" />
                  <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => setContent({ ...content, payment_methods: content.payment_methods.filter((_, i) => i !== idx) })}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button size="sm" variant="outline" className="h-8"
                onClick={() => setContent({ ...content, payment_methods: [...content.payment_methods, "New Method"] })}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Link Columns</Label>
              <Button size="sm" variant="outline" className="h-8" onClick={addColumn}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Column
              </Button>
            </div>
            {content.columns.map((col, colIdx) => (
              <div key={colIdx} className="rounded-sm border border-[var(--rule)] p-4 bg-muted/30 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <Input
                    value={col.title}
                    onChange={(e) => {
                      const next = [...content.columns]
                      next[colIdx].title = e.target.value
                      setContent({ ...content, columns: next })
                    }}
                    placeholder="Column title"
                    className="h-8 max-w-xs text-xs font-semibold"
                  />
                  <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => removeColumn(colIdx)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {col.links.map((link, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_1fr_36px] gap-2 items-center">
                      <Input value={link.label} onChange={(e) => updateColumn(colIdx, idx, "label", e.target.value)} placeholder="Label" className="h-8 text-xs" />
                      <Input value={link.href} onChange={(e) => updateColumn(colIdx, idx, "href", e.target.value)} placeholder="/products" className="h-8 text-xs" />
                      <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => removeLink(colIdx, idx)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" className="h-8" onClick={() => addLink(colIdx)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Link
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}