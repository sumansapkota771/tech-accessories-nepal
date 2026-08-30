"use client"

import { useState, useEffect } from "react"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ImageUpload } from "@/components/ui/image-upload"
import { useToast } from "@/hooks/use-toast"
import { Save, Eye, Plus, Trash2 } from "lucide-react"

interface HeroContent {
  id?: string
  title: string
  subtitle: string
  description: string
  primary_image_url: string
  secondary_image_url?: string
  badge_text: string
  cta_primary_text: string
  cta_primary_url: string
  cta_secondary_text: string
  cta_secondary_url: string
  metadata: {
    trust_indicators?: Array<{ icon: string; text: string }>
    floating_badges?: Array<{ emoji: string; title: string; subtitle: string }>
    stats?: { value: string; label: string }
  }
  is_active: boolean
}

const DEFAULT_HERO_DATA: HeroContent = {
  title: "Premium Tech. Zero Hassle.",
  subtitle: "Trusted by 10,000+ customers across Nepal",
  description:
    "From fast chargers to studio-quality audio — all verified, all authentic, delivered to your door across Nepal.",
  primary_image_url:
    "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800&h=800&fit=crop",
  badge_text: "Trusted by 10,000+ customers across Nepal",
  cta_primary_text: "Shop All Products",
  cta_primary_url: "/products",
  cta_secondary_text: "Browse Categories",
  cta_secondary_url: "/categories",
  metadata: {
    trust_indicators: [
      { icon: "shield", text: "Authentic Products" },
      { icon: "zap", text: "Fast Delivery" },
      { icon: "credit-card", text: "Cash on Delivery" },
    ],
    floating_badges: [
      { emoji: "⚡", title: "Fast Charging", subtitle: "65W GaN" },
      { emoji: "🎧", title: "Premium Audio", subtitle: "ANC Earbuds" },
    ],
    stats: { value: "500+", label: "Products Available" },
  },
  is_active: true,
}

export function HeroContentManager() {
  const [content, setContent] = useState<HeroContent>(DEFAULT_HERO_DATA)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const supabase = createBrowserClient()

  useEffect(() => {
    loadContent()
  }, [])

  const loadContent = async () => {
    try {
      const { data, error } = await supabase
        .from("homepage_content")
        .select("*")
        .eq("section_type", "hero")
        .maybeSingle()

      if (error) throw error

      if (data) {
        setContent({
          id: data.id,
          title: data.title || DEFAULT_HERO_DATA.title,
          subtitle: data.subtitle || DEFAULT_HERO_DATA.subtitle,
          description: data.description || DEFAULT_HERO_DATA.description,
          primary_image_url: data.primary_image_url || DEFAULT_HERO_DATA.primary_image_url,
          secondary_image_url: data.secondary_image_url || "",
          badge_text: data.badge_text || DEFAULT_HERO_DATA.badge_text,
          cta_primary_text: data.cta_primary_text || DEFAULT_HERO_DATA.cta_primary_text,
          cta_primary_url: data.cta_primary_url || DEFAULT_HERO_DATA.cta_primary_url,
          cta_secondary_text: data.cta_secondary_text || DEFAULT_HERO_DATA.cta_secondary_text,
          cta_secondary_url: data.cta_secondary_url || DEFAULT_HERO_DATA.cta_secondary_url,
          metadata: {
            trust_indicators: data.metadata?.trust_indicators || DEFAULT_HERO_DATA.metadata.trust_indicators,
            floating_badges: data.metadata?.floating_badges || DEFAULT_HERO_DATA.metadata.floating_badges,
            stats: data.metadata?.stats || DEFAULT_HERO_DATA.metadata.stats,
          },
          is_active: data.is_active ?? true,
        })
      }
    } catch (error) {
      console.error("Error loading hero content:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    if (!content) return

    setIsSaving(true)
    try {
      const payload = {
        section_type: "hero",
        title: content.title,
        subtitle: content.subtitle,
        description: content.description,
        primary_image_url: content.primary_image_url,
        secondary_image_url: content.secondary_image_url,
        badge_text: content.badge_text,
        cta_primary_text: content.cta_primary_text,
        cta_primary_url: content.cta_primary_url,
        cta_secondary_text: content.cta_secondary_text,
        cta_secondary_url: content.cta_secondary_url,
        metadata: content.metadata,
        is_active: content.is_active,
        updated_at: new Date().toISOString(),
      }

      if (content.id) {
        const { error } = await supabase
          .from("homepage_content")
          .update(payload)
          .eq("id", content.id)
        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from("homepage_content")
          .upsert(payload, { onConflict: "section_type" })
          .select()
          .single()
        if (error) throw error
        if (data) setContent((prev) => ({ ...prev, id: data.id }))
      }

      toast({
        title: "Success",
        description: "Hero content updated successfully",
      })
    } catch (error: any) {
      console.error("Error saving hero content:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save hero content",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const addTrustIndicator = () => {
    if (!content) return
    const indicators = content.metadata.trust_indicators || []
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        trust_indicators: [...indicators, { icon: "shield", text: "New Indicator" }],
      },
    })
  }

  const removeTrustIndicator = (index: number) => {
    if (!content) return
    const indicators = content.metadata.trust_indicators || []
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        trust_indicators: indicators.filter((_, i) => i !== index),
      },
    })
  }

  const updateTrustIndicator = (index: number, field: string, value: string) => {
    if (!content) return
    const indicators = content.metadata.trust_indicators || []
    indicators[index] = { ...indicators[index], [field]: value }
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        trust_indicators: indicators,
      },
    })
  }

  const addFloatingBadge = () => {
    if (!content) return
    const badges = content.metadata.floating_badges || []
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        floating_badges: [...badges, { emoji: "⚡", title: "New Badge", subtitle: "Subtitle" }],
      },
    })
  }

  const removeFloatingBadge = (index: number) => {
    if (!content) return
    const badges = content.metadata.floating_badges || []
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        floating_badges: badges.filter((_, i) => i !== index),
      },
    })
  }

  const updateFloatingBadge = (index: number, field: string, value: string) => {
    if (!content) return
    const badges = content.metadata.floating_badges || []
    badges[index] = { ...badges[index], [field]: value }
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        floating_badges: badges,
      },
    })
  }

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>
  }

  if (!content) {
    return <div className="p-8">No hero content found</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Hero Section Content</h2>
          <p className="text-sm text-muted-foreground">
            Manage homepage hero section images, text, and CTAs
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <a href="/" target="_blank" className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Preview
            </a>
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="content" className="w-full">
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="images">Images</TabsTrigger>
          <TabsTrigger value="cta">Call to Actions</TabsTrigger>
          <TabsTrigger value="badges">Floating Badges</TabsTrigger>
          <TabsTrigger value="trust">Trust Indicators</TabsTrigger>
        </TabsList>

        {/* Content Tab */}
        <TabsContent value="content" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hero Text Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Main Heading</Label>
                <Input
                  id="title"
                  value={content.title}
                  onChange={(e) => setContent({ ...content, title: e.target.value })}
                  placeholder="Premium Tech. Zero Hassle."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Large heading text. Use a period to split into two lines with gradient effect.
                </p>
              </div>

              <div>
                <Label htmlFor="badge">Badge Text</Label>
                <Input
                  id="badge"
                  value={content.badge_text}
                  onChange={(e) => setContent({ ...content, badge_text: e.target.value })}
                  placeholder="Trusted by 10,000+ customers"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={content.description}
                  onChange={(e) => setContent({ ...content, description: e.target.value })}
                  placeholder="From fast chargers to studio-quality audio..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Images Tab */}
        <TabsContent value="images" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hero Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Primary Hero Image</Label>
                <p className="text-sm text-muted-foreground mb-4">
                  Main image displayed in the hero section (800x800px recommended)
                </p>
                <ImageUpload
                  value={content.primary_image_url}
                  onChange={(url) => setContent({ ...content, primary_image_url: url })}
                  bucket="public"
                  folder="homepage/hero"
                />
                {content.primary_image_url && (
                  <div className="mt-4">
                    <img
                      src={content.primary_image_url}
                      alt="Primary hero"
                      className="w-full max-w-md rounded-lg border"
                    />
                  </div>
                )}
              </div>

              <div>
                <Label>Secondary Image (Optional)</Label>
                <p className="text-sm text-muted-foreground mb-4">
                  Additional image for split layouts or backgrounds
                </p>
                <ImageUpload
                  value={content.secondary_image_url || ""}
                  onChange={(url) => setContent({ ...content, secondary_image_url: url })}
                  bucket="public"
                  folder="homepage/hero"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CTA Tab */}
        <TabsContent value="cta" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Call to Action Buttons</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Primary Button</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Button Text</Label>
                    <Input
                      value={content.cta_primary_text}
                      onChange={(e) =>
                        setContent({ ...content, cta_primary_text: e.target.value })
                      }
                      placeholder="Shop All Products"
                    />
                  </div>
                  <div>
                    <Label>Button URL</Label>
                    <Input
                      value={content.cta_primary_url}
                      onChange={(e) =>
                        setContent({ ...content, cta_primary_url: e.target.value })
                      }
                      placeholder="/products"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Secondary Button</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Button Text</Label>
                    <Input
                      value={content.cta_secondary_text}
                      onChange={(e) =>
                        setContent({ ...content, cta_secondary_text: e.target.value })
                      }
                      placeholder="Browse Categories"
                    />
                  </div>
                  <div>
                    <Label>Button URL</Label>
                    <Input
                      value={content.cta_secondary_url}
                      onChange={(e) =>
                        setContent({ ...content, cta_secondary_url: e.target.value })
                      }
                      placeholder="/categories"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Floating Badges Tab */}
        <TabsContent value="badges" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Floating Product Badges</CardTitle>
                <Button onClick={addFloatingBadge} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Badge
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {content.metadata.floating_badges?.map((badge, index) => (
                <div key={index} className="p-4 border rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Badge {index + 1}</h4>
                    <Button
                      onClick={() => removeFloatingBadge(index)}
                      variant="ghost"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Emoji</Label>
                      <Input
                        value={badge.emoji}
                        onChange={(e) => updateFloatingBadge(index, "emoji", e.target.value)}
                        placeholder="⚡"
                      />
                    </div>
                    <div>
                      <Label>Title</Label>
                      <Input
                        value={badge.title}
                        onChange={(e) => updateFloatingBadge(index, "title", e.target.value)}
                        placeholder="Fast Charging"
                      />
                    </div>
                    <div>
                      <Label>Subtitle</Label>
                      <Input
                        value={badge.subtitle}
                        onChange={(e) => updateFloatingBadge(index, "subtitle", e.target.value)}
                        placeholder="65W GaN"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trust Indicators Tab */}
        <TabsContent value="trust" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Trust Indicators</CardTitle>
                <Button onClick={addTrustIndicator} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Indicator
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {content.metadata.trust_indicators?.map((indicator, index) => (
                <div key={index} className="p-4 border rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Indicator {index + 1}</h4>
                    <Button
                      onClick={() => removeTrustIndicator(index)}
                      variant="ghost"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Icon Name</Label>
                      <Input
                        value={indicator.icon}
                        onChange={(e) => updateTrustIndicator(index, "icon", e.target.value)}
                        placeholder="shield"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Lucide icon name (shield, zap, credit-card, etc.)
                      </p>
                    </div>
                    <div>
                      <Label>Text</Label>
                      <Input
                        value={indicator.text}
                        onChange={(e) => updateTrustIndicator(index, "text", e.target.value)}
                        placeholder="Authentic Products"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
