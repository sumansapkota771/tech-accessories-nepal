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
import { useToast } from "@/hooks/use-toast"
import { Save, Plus, Trash2, Award, Eye, ExternalLink } from "lucide-react"

interface StandardFeature {
  icon: string
  title: string
  description: string
}

interface StandardsContent {
  id?: string
  section_type: string
  title: string
  subtitle: string
  description: string
  primary_image_url: string
  badge_text: string
  cta_primary_text: string
  cta_primary_url: string
  metadata: {
    rating_badge?: { value: string; label: string }
    delivery_badge?: { value: string; label: string }
    features: StandardFeature[]
  }
  is_active: boolean
}

export function StandardsManager() {
  const [content, setContent] = useState<StandardsContent>({
    section_type: "standards",
    title: "Quality You Can Rely On",
    subtitle: "Why Choose Us",
    description:
      "We partner with authorized distributors to bring you authentic tech accessories at the best prices. Every product is verified, tested, and backed by warranty.",
    primary_image_url:
      "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=1000&fit=crop",
    badge_text: "Why Choose Us",
    cta_primary_text: "Learn More About Us",
    cta_primary_url: "/about",
    metadata: {
      rating_badge: { value: "4.9★", label: "Customer Rating" },
      delivery_badge: { value: "24h", label: "Fast Delivery" },
      features: [
        {
          icon: "shield",
          title: "100% Authentic",
          description: "Only genuine products from verified distributors",
        },
        {
          icon: "truck",
          title: "Fast Delivery",
          description: "Nationwide delivery with real-time tracking",
        },
        {
          icon: "award",
          title: "Warranty Included",
          description: "Manufacturer warranty on all products",
        },
      ],
    },
    is_active: true,
  })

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
        .eq("section_type", "standards")
        .maybeSingle()

      if (error) throw error

      if (data) {
        setContent({
          id: data.id,
          section_type: data.section_type,
          title: data.title || "",
          subtitle: data.subtitle || "",
          description: data.description || "",
          primary_image_url: data.primary_image_url || "",
          badge_text: data.badge_text || "Why Choose Us",
          cta_primary_text: data.cta_primary_text || "Learn More About Us",
          cta_primary_url: data.cta_primary_url || "/about",
          metadata: {
            rating_badge: data.metadata?.rating_badge || { value: "4.9★", label: "Customer Rating" },
            delivery_badge: data.metadata?.delivery_badge || { value: "24h", label: "Fast Delivery" },
            features: data.metadata?.features || [],
          },
          is_active: data.is_active ?? true,
        })
      }
    } catch (error) {
      console.error("Error loading standards:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        section_type: "standards",
        title: content.title,
        subtitle: content.subtitle,
        description: content.description,
        primary_image_url: content.primary_image_url,
        badge_text: content.badge_text,
        cta_primary_text: content.cta_primary_text,
        cta_primary_url: content.cta_primary_url,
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
        title: "Quality Standards Saved",
        description: "Standards and Split Feature section updated successfully.",
      })
    } catch (error: any) {
      console.error("Error saving standards:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save standards content",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const addFeature = () => {
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        features: [
          ...content.metadata.features,
          { icon: "shield", title: "New Quality Feature", description: "Highlight your verified service benefit." },
        ],
      },
    })
  }

  const removeFeature = (idx: number) => {
    setContent({
      ...content,
      metadata: {
        ...content.metadata,
        features: content.metadata.features.filter((_, i) => i !== idx),
      },
    })
  }

  const updateFeature = (idx: number, field: keyof StandardFeature, val: string) => {
    const next = [...content.metadata.features]
    next[idx] = { ...next[idx], [field]: val }
    setContent({
      ...content,
      metadata: { ...content.metadata, features: next },
    })
  }

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading standards content...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <Award className="h-5 w-5 text-[var(--signal)]" />
            Quality Standards &amp; Showcase Section
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the split visual showcase section with dynamic image and feature highlights.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/" target="_blank" className="inline-flex items-center gap-1.5">
              <Eye className="h-4 w-4" /> Live Preview
            </a>
          </Button>
          <Button onClick={handleSave} disabled={isSaving} size="sm">
            <Save className="h-4 w-4 mr-1.5" />
            {isSaving ? "Saving..." : "Save Standards"}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: Text & CTA */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Headlines & Description</CardTitle>
              <CardDescription>Hero text for the split quality section</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="std-badge">Badge Text</Label>
                <Input
                  id="std-badge"
                  value={content.badge_text}
                  onChange={(e) => setContent({ ...content, badge_text: e.target.value })}
                  placeholder="Why Choose Us"
                />
              </div>
              <div>
                <Label htmlFor="std-title">Headline</Label>
                <Input
                  id="std-title"
                  value={content.title}
                  onChange={(e) => setContent({ ...content, title: e.target.value })}
                  placeholder="Quality You Can Rely On"
                />
              </div>
              <div>
                <Label htmlFor="std-desc">Description</Label>
                <Textarea
                  id="std-desc"
                  value={content.description}
                  onChange={(e) => setContent({ ...content, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <Label>CTA Button Label</Label>
                  <Input
                    value={content.cta_primary_text}
                    onChange={(e) => setContent({ ...content, cta_primary_text: e.target.value })}
                    placeholder="Learn More About Us"
                  />
                </div>
                <div>
                  <Label>CTA Button Target URL</Label>
                  <Input
                    value={content.cta_primary_url}
                    onChange={(e) => setContent({ ...content, cta_primary_url: e.target.value })}
                    placeholder="/about"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Floating Badges */}
          <Card>
            <CardHeader>
              <CardTitle>Floating Metric Badges</CardTitle>
              <CardDescription>Overlaid floating tags on the showcase graphic</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 border border-[var(--rule)] rounded-sm bg-muted/40">
                <div>
                  <Label>Top Badge Value</Label>
                  <Input
                    value={content.metadata.rating_badge?.value || ""}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        metadata: {
                          ...content.metadata,
                          rating_badge: {
                            value: e.target.value,
                            label: content.metadata.rating_badge?.label || "Customer Rating",
                          },
                        },
                      })
                    }
                    placeholder="4.9★"
                  />
                </div>
                <div>
                  <Label>Top Badge Label</Label>
                  <Input
                    value={content.metadata.rating_badge?.label || ""}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        metadata: {
                          ...content.metadata,
                          rating_badge: {
                            value: content.metadata.rating_badge?.value || "4.9★",
                            label: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder="Customer Rating"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 border border-[var(--rule)] rounded-sm bg-muted/40">
                <div>
                  <Label>Bottom Badge Value</Label>
                  <Input
                    value={content.metadata.delivery_badge?.value || ""}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        metadata: {
                          ...content.metadata,
                          delivery_badge: {
                            value: e.target.value,
                            label: content.metadata.delivery_badge?.label || "Fast Delivery",
                          },
                        },
                      })
                    }
                    placeholder="24h"
                  />
                </div>
                <div>
                  <Label>Bottom Badge Label</Label>
                  <Input
                    value={content.metadata.delivery_badge?.label || ""}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        metadata: {
                          ...content.metadata,
                          delivery_badge: {
                            value: content.metadata.delivery_badge?.value || "24h",
                            label: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder="Fast Delivery"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Image & Features */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Showcase Media</CardTitle>
              <CardDescription>Main photograph or custom 3D rendering</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ImageUpload
                label="Showcase Image (Upload or Paste URL)"
                value={content.primary_image_url}
                onChange={(url) => setContent({ ...content, primary_image_url: url })}
                bucket="images"
                folder="homepage"
              />
              <div>
                <Label htmlFor="std-img-url" className="text-xs text-muted-foreground">Direct Image URL</Label>
                <Input
                  id="std-img-url"
                  value={content.primary_image_url}
                  onChange={(e) => setContent({ ...content, primary_image_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
              {content.primary_image_url && (
                <div className="relative aspect-[4/3] rounded-lg overflow-hidden border bg-muted">
                  <Image
                    src={content.primary_image_url}
                    alt="Showcase preview"
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    className="object-cover"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Features ({content.metadata.features.length})</CardTitle>
                  <CardDescription>Highlighted feature bullets with icons</CardDescription>
                </div>
                <Button onClick={addFeature} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-1.5" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {content.metadata.features.map((feat, idx) => (
                <div key={idx} className="p-4 border border-[var(--rule)] rounded-sm space-y-3 bg-muted/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Feature #{idx + 1}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFeature(idx)}
                      className="text-destructive h-7 w-7 p-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label className="text-xs">Icon (shield/truck/award/zap)</Label>
                      <Input
                        value={feat.icon}
                        onChange={(e) => updateFeature(idx, "icon", e.target.value)}
                        placeholder="shield"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs">Title</Label>
                      <Input
                        value={feat.title}
                        onChange={(e) => updateFeature(idx, "title", e.target.value)}
                        placeholder="100% Authentic"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input
                      value={feat.description}
                      onChange={(e) => updateFeature(idx, "description", e.target.value)}
                      placeholder="Details..."
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
