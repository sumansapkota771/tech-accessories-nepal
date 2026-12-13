"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ImageUpload } from "@/components/ui/image-upload"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Save,
  Plus,
  Trash2,
  ChevronsUpDown,
  Eye,
  EyeOff,
  BadgePercent,
  RotateCcw,
  Package,
  Unlink,
} from "lucide-react"

interface OfferSlide {
  id: string
  badge?: string
  title: string
  subtitle?: string
  cta_text?: string
  cta_url?: string
  gradient?: string
  image_url?: string
  show_text?: boolean
  product_id?: string
  price?: number
  original_price?: number
}

interface OffersState {
  id?: string
  section_type: string
  title: string
  subtitle: string
  is_active: boolean
  published: boolean
  slides: OfferSlide[]
}

const MOCK_ID = "offer-1"

const MOCK_OFFERS: OffersState = {
  section_type: "offers",
  title: "Featured Offers",
  subtitle: "Hand-picked deals, refreshed every week",
  is_active: true,
  published: true,
  slides: [
    {
      id: "offer-1",
      badge: "Best Seller",
      title: "Fast 65W GaN Charger",
      subtitle: "Charge a laptop + phone simultaneously",
      cta_text: "Shop Chargers",
      cta_url: "/products?sort=newest",
      gradient: "linear-gradient(135deg, #4f2f8a 0%, #7b4bd6 100%)",
    },
    {
      id: "offer-2",
      badge: "New Arrival",
      title: "ANC Wireless Earbuds",
      subtitle: "Studio sound, all-day battery, active noise cancellation",
      cta_text: "Shop Audio",
      cta_url: "/products?sort=popular",
      gradient: "linear-gradient(135deg, #0e7490 0%, #22b8cf 100%)",
    },
    {
      id: "offer-3",
      badge: "Bundle Deal",
      title: "Cable & Adapter Kits",
      subtitle: "Braided cables + fast adapters for every device",
      cta_text: "Shop Kits",
      cta_url: "/products",
      gradient: "linear-gradient(135deg, #374151 0%, #6b7280 100%)",
    },
  ],
}

const GRADIENT_PRESETS = [
  "linear-gradient(135deg, #4f2f8a 0%, #7b4bd6 100%)",
  "linear-gradient(135deg, #0e7490 0%, #22b8cf 100%)",
  "linear-gradient(135deg, #374151 0%, #6b7280 100%)",
  "linear-gradient(135deg, #7c2d12 0%, #ea580c 100%)",
  "linear-gradient(135deg, #14532d 0%, #16a34a 100%)",
  "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
]

const newSlideId = () => `offer-${Date.now()}`

export function OffersManager() {
  const [offers, setOffers] = useState<OffersState>(MOCK_OFFERS)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [products, setProducts] = useState<{ id: string; name: string }[]>([])
  const { toast } = useToast()
  const supabase = createBrowserClient()

  useEffect(() => {
    loadData()
    loadProducts()
  }, [])

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name")
        .eq("is_deleted", false)
        .eq("is_active", true)
        .order("name")
        .limit(500)
      if (!error && data) setProducts(data)
    } catch (err) {
      console.error("Error loading products:", err)
    }
  }

  const loadData = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from("homepage_content")
        .select("*")
        .eq("section_type", "offers")
        .maybeSingle()

      if (error) throw error

      if (data) {
        setOffers({
          id: data.id,
          section_type: "offers",
          title: data.title || MOCK_OFFERS.title,
          subtitle: data.subtitle || MOCK_OFFERS.subtitle,
          is_active: data.is_active ?? true,
          published: data.metadata?.published ?? true,
          slides:
            Array.isArray(data.metadata?.slides) && data.metadata.slides.length > 0
              ? data.metadata.slides
              : MOCK_OFFERS.slides,
        })
      }
    } catch (err) {
      console.error("Error loading offers:", err)
      toast({
        title: "Error",
        description: "Failed to load offers section.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        section_type: "offers",
        title: offers.title,
        subtitle: offers.subtitle,
        metadata: {
          published: offers.published,
          slides: offers.slides,
        },
        is_active: offers.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase
        .from("homepage_content")
        .upsert(payload, { onConflict: "section_type" })

      if (error) throw error

      toast({
        title: "Offers Section Saved",
        description: "The featured offers carousel has been updated on the storefront.",
      })
    } catch (error: any) {
      console.error("Error saving offers:", error)
      toast({
        title: "Error",
        description: error?.message || "Failed to save offers section.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateSlide = (id: string, field: keyof OfferSlide, value: any) => {
    setOffers({
      ...offers,
      slides: offers.slides.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    })
  }

  const addSlide = () => {
    setOffers({
      ...offers,
      slides: [
        ...offers.slides,
        {
          id: newSlideId(),
          badge: "Special",
          title: "New Offer",
          subtitle: "Describe this offer",
          cta_text: "Shop Now",
          cta_url: "/products",
          gradient: GRADIENT_PRESETS[offers.slides.length % GRADIENT_PRESETS.length],
        },
      ],
    })
  }

  const removeSlide = (id: string) => {
    setOffers({ ...offers, slides: offers.slides.filter((s) => s.id !== id) })
  }

  const moveSlide = (index: number, dir: -1 | 1) => {
    const next = [...offers.slides]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setOffers({ ...offers, slides: next })
  }

  const restoreMock = () => {
    setOffers(MOCK_OFFERS)
  }

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading Offers Section...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <BadgePercent className="h-5 w-5 text-[var(--signal)]" />
            Featured Offers Carousel
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            16:9 auto-sliding banner on the products page. Add, reorder, preview and publish your offers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={restoreMock}>
            <RotateCcw className="h-4 w-4 mr-1.5" /> Load Mock Data
          </Button>
          <a href="/products" target="_blank" className="inline-flex">
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-1.5" /> Live Preview
            </Button>
          </a>
          <Button onClick={handleSave} disabled={isSaving} size="sm">
            <Save className="h-4 w-4 mr-1.5" />
            {isSaving ? "Saving..." : "Save Section"}
          </Button>
        </div>
      </div>

      {/* Publish / Show toggles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <ChevronsUpDown className="h-4 w-4 text-[var(--signal)]" />
            Status Controls
          </CardTitle>
          <CardDescription>
            Control whether the section is published and shown on the storefront.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Visible on storefront</p>
                <p className="text-xs text-muted-foreground">Show / hide the whole section (is_active)</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={offers.is_active}
              onClick={() => setOffers({ ...offers, is_active: !offers.is_active })}
              className={`relative h-7 w-12 rounded-full transition-colors ${offers.is_active ? "bg-[var(--brand-green)]" : "bg-[var(--rule-strong)]"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${offers.is_active ? "left-6" : "left-1"}`}
              />
            </button>
          </div>

          <div className="h-px bg-border" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Published</p>
                <p className="text-xs text-muted-foreground">Draft offers are hidden until published</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={offers.published}
              onClick={() => setOffers({ ...offers, published: !offers.published })}
              className={`relative h-7 w-12 rounded-full transition-colors ${offers.published ? "bg-[var(--signal)]" : "bg-[var(--rule-strong)]"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${offers.published ? "left-6" : "left-1"}`}
              />
            </button>
          </div>

          {(!offers.is_active || !offers.published) && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              This section is currently {!offers.published ? "unpublished (draft)" : !offers.is_active ? "hidden" : ""} and
              will not appear on the storefront until {!offers.published ? "published" : "shown"}.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Section meta */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold">Section Heading</CardTitle>
          <CardDescription>Label above the carousel</CardDescription>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>Title</Label>
            <Input
              value={offers.title}
              onChange={(e) => setOffers({ ...offers, title: e.target.value })}
              placeholder="Featured Offers"
            />
          </div>
          <div>
            <Label>Subtitle</Label>
            <Input
              value={offers.subtitle}
              onChange={(e) => setOffers({ ...offers, subtitle: e.target.value })}
              placeholder="Hand-picked deals..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Slides */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Offer Slides</CardTitle>
            <CardDescription>Each slide is shown in the 16:9 carousel. First slide appears first.</CardDescription>
          </div>
          <Button size="sm" onClick={addSlide}>
            <Plus className="h-4 w-4 mr-1" /> Add Slide
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {offers.slides.map((slide, idx) => (
            <div key={slide.id} className="p-4 border border-[var(--rule)] rounded-sm bg-muted/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Slide {idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => moveSlide(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move slide up"
                  >
                    <ChevronsUpDown className="h-4 w-4 rotate-90" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-destructive"
                    onClick={() => removeSlide(slide.id)}
                    disabled={offers.slides.length <= 1}
                    aria-label="Remove slide"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Badge</Label>
                  <Input
                    value={slide.badge || ""}
                    onChange={(e) => updateSlide(slide.id, "badge", e.target.value)}
                    placeholder="Best Seller"
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs">Title</Label>
                  <Input
                    value={slide.title}
                    onChange={(e) => updateSlide(slide.id, "title", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs">Subtitle</Label>
                <Textarea
                  value={slide.subtitle || ""}
                  onChange={(e) => updateSlide(slide.id, "subtitle", e.target.value)}
                  rows={1}
                  className="text-xs"
                />
              </div>

              <div>
                <Label className="text-xs">Display</Label>
                <div className="flex gap-1 p-1 rounded-md bg-muted w-fit">
                  <button
                    type="button"
                    onClick={() => updateSlide(slide.id, "show_text", true)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      slide.show_text !== false ? "bg-background shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    Text + picture
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSlide(slide.id, "show_text", false)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      slide.show_text === false ? "bg-background shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    Picture only
                  </button>
                </div>
                {slide.show_text === false && (
                  <p className="text-[0.65rem] text-muted-foreground mt-1">
                    Text is hidden on this slide — only the background image is shown.
                  </p>
                )}
              </div>

              <div>
                <Label className="text-xs">Slide Image</Label>
                <p className="text-[0.65rem] text-muted-foreground mb-2">
                  16:9 banner image. Leave empty to use the gradient background instead.
                </p>
                <ImageUpload
                  label=""
                  value={slide.image_url || ""}
                  onChange={(url) => updateSlide(slide.id, "image_url", url)}
                  bucket="images"
                  folder="homepage/offers"
                />
                {slide.image_url && (
                  <div className="relative mt-2 rounded-md overflow-hidden border aspect-video w-full max-w-sm">
                    <Image src={slide.image_url} alt={slide.title} fill sizes="384px" className="object-cover" />
                  </div>
                )}
              </div>

              <div>
                <Label className="text-xs">Link to Product</Label>
                <p className="text-[0.65rem] text-muted-foreground mb-2">
                  Optional. When set, the whole slide opens that product&apos;s detail page
                  directly and the title/price/image are pulled from the live product data.
                </p>
                <div className="flex gap-2">
                  <Select
                    value={slide.product_id || "none"}
                    onValueChange={(val) => {
                      updateSlide(slide.id, "product_id", val === "none" ? undefined : val)
                      updateSlide(slide.id, "price", undefined)
                      updateSlide(slide.id, "original_price", undefined)
                    }}
                  >
                    <SelectTrigger className="w-full text-xs" size="sm">
                      <SelectValue placeholder="Select a product…" />
                    </SelectTrigger>
                    <SelectContent>
                      {slide.product_id && (
                        <SelectItem value="none">None — use CTA link below</SelectItem>
                      )}
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-xs">
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {slide.product_id && (
                  <button
                    type="button"
                    onClick={() => updateSlide(slide.id, "product_id", undefined)}
                    className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-destructive hover:underline"
                  >
                    <Unlink className="h-3.5 w-3.5" /> Remove product link
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">CTA Text</Label>
                  <Input
                    value={slide.cta_text || ""}
                    onChange={(e) => updateSlide(slide.id, "cta_text", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs">CTA Link (/products...)</Label>
                  <Input
                    value={slide.cta_url || ""}
                    onChange={(e) => updateSlide(slide.id, "cta_url", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              {slide.product_id && (
                <p className="text-[0.65rem] flex items-center gap-1 text-[var(--signal)]">
                  <Package className="h-3.5 w-3.5" />
                  Slide links to /products/{slide.product_id} — CTA link is ignored while a
                  product is linked.
                </p>
              )}

              <div>
                <Label className="text-xs">Background Color / Gradient (CSS)</Label>
                <Input
                  value={slide.gradient || ""}
                  onChange={(e) => updateSlide(slide.id, "gradient", e.target.value)}
                  className="h-8 text-xs font-mono"
                  placeholder="linear-gradient(135deg, #4f2f8a, #7b4bd6)"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateSlide(slide.id, "gradient", g)}
                      className="h-7 w-10 rounded-sm border border-border"
                      style={{ background: g }}
                      aria-label="Apply gradient"
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}

          {offers.slides.length === 0 && (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No slides yet. Add one to start building your carousel.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
