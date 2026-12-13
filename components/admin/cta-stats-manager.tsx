"use client"

import { useState, useEffect } from "react"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Save, Plus, Trash2, Zap, BarChart3, Eye } from "lucide-react"

interface CtaContent {
  id?: string
  section_type: string
  title: string
  subtitle: string
  description: string
  badge_text: string
  cta_primary_text: string
  cta_primary_url: string
  cta_secondary_text: string
  cta_secondary_url: string
  metadata: {
    trust_points: string[]
  }
  is_active: boolean
}

interface StatsContent {
  id?: string
  section_type: string
  title: string
  subtitle: string
  description: string
  is_active: boolean
}

export function CtaStatsManager() {
  const [cta, setCta] = useState<CtaContent>({
    section_type: "cta",
    title: "Ready to Upgrade Your Tech Experience?",
    subtitle: "Start Shopping Today",
    description: "Browse our collection of premium tech accessories, all backed by warranty and fast delivery across Nepal.",
    badge_text: "Start Shopping Today",
    cta_primary_text: "Shop Now",
    cta_primary_url: "/products",
    cta_secondary_text: "Browse Categories",
    cta_secondary_url: "/categories",
    metadata: {
      trust_points: [
        "Free Delivery over Rs. 5,000",
        "Cash on Delivery Available",
        "Manufacturer Warranty",
      ],
    },
    is_active: true,
  })

  const [stats, setStats] = useState<StatsContent>({
    section_type: "stats",
    title: "The marketplace today",
    subtitle: "",
    description: "Building Nepal's most trusted tech accessories marketplace",
    is_active: true,
  })

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const supabase = createBrowserClient()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from("homepage_content")
        .select("*")
        .in("section_type", ["cta", "stats"])

      if (error) throw error

      if (data) {
        data.forEach((row: any) => {
          if (row.section_type === "cta") {
            setCta({
              id: row.id,
              section_type: "cta",
              title: row.title || cta.title,
              subtitle: row.subtitle || cta.subtitle,
              description: row.description || cta.description,
              badge_text: row.badge_text || cta.badge_text,
              cta_primary_text: row.cta_primary_text || cta.cta_primary_text,
              cta_primary_url: row.cta_primary_url || cta.cta_primary_url,
              cta_secondary_text: row.cta_secondary_text || cta.cta_secondary_text,
              cta_secondary_url: row.cta_secondary_url || cta.cta_secondary_url,
              metadata: {
                trust_points: row.metadata?.trust_points || cta.metadata.trust_points,
              },
              is_active: row.is_active ?? true,
            })
          } else if (row.section_type === "stats") {
            setStats({
              id: row.id,
              section_type: "stats",
              title: row.title || stats.title,
              subtitle: row.subtitle || "",
              description: row.description || stats.description,
              is_active: row.is_active ?? true,
            })
          }
        })
      }
    } catch (err) {
      console.error("Error loading CTA/Stats:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // 1. Save CTA
      const ctaPayload = {
        section_type: "cta",
        title: cta.title,
        subtitle: cta.subtitle,
        description: cta.description,
        badge_text: cta.badge_text,
        cta_primary_text: cta.cta_primary_text,
        cta_primary_url: cta.cta_primary_url,
        cta_secondary_text: cta.cta_secondary_text,
        cta_secondary_url: cta.cta_secondary_url,
        metadata: cta.metadata,
        is_active: cta.is_active,
        updated_at: new Date().toISOString(),
      }

      await supabase
        .from("homepage_content")
        .upsert(ctaPayload, { onConflict: "section_type" })

      // 2. Save Stats
      const statsPayload = {
        section_type: "stats",
        title: stats.title,
        subtitle: stats.subtitle,
        description: stats.description,
        metadata: {},
        is_active: stats.is_active,
        updated_at: new Date().toISOString(),
      }

      await supabase
        .from("homepage_content")
        .upsert(statsPayload, { onConflict: "section_type" })

      toast({
        title: "CTA & Statistics Saved",
        description: "Homepage promotional CTA banner and statistics updated.",
      })
    } catch (error: any) {
      console.error("Error saving CTA/stats:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save CTA & stats",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const addTrustPoint = () => {
    setCta({
      ...cta,
      metadata: {
        trust_points: [...cta.metadata.trust_points, "New Trust Advantage"],
      },
    })
  }

  const removeTrustPoint = (idx: number) => {
    setCta({
      ...cta,
      metadata: {
        trust_points: cta.metadata.trust_points.filter((_, i) => i !== idx),
      },
    })
  }

  const updateTrustPoint = (idx: number, val: string) => {
    const next = [...cta.metadata.trust_points]
    next[idx] = val
    setCta({
      ...cta,
      metadata: { trust_points: next },
    })
  }

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading CTA & Stats...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <Zap className="h-5 w-5 text-[var(--signal)]" />
            CTA Banner &amp; Marketplace Numbers
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the bottom call-to-action banner and the heading above the marketplace numbers.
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
            {isSaving ? "Saving..." : "Save All"}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Modern CTA Banner */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--signal)]" />
              Modern CTA Banner
            </CardTitle>
            <CardDescription>Hero call-to-action block before the footer</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Badge Text</Label>
              <Input
                value={cta.badge_text}
                onChange={(e) => setCta({ ...cta, badge_text: e.target.value })}
                placeholder="Start Shopping Today"
              />
            </div>
            <div>
              <Label>Main Headline</Label>
              <Input
                value={cta.title}
                onChange={(e) => setCta({ ...cta, title: e.target.value })}
                placeholder="Ready to Upgrade Your Tech Experience?"
              />
            </div>
            <div>
              <Label>Supporting Copy</Label>
              <Textarea
                value={cta.description}
                onChange={(e) => setCta({ ...cta, description: e.target.value })}
                rows={2}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              <div>
                <Label>Primary CTA Text</Label>
                <Input
                  value={cta.cta_primary_text}
                  onChange={(e) => setCta({ ...cta, cta_primary_text: e.target.value })}
                />
              </div>
              <div>
                <Label>Primary CTA Link</Label>
                <Input
                  value={cta.cta_primary_url}
                  onChange={(e) => setCta({ ...cta, cta_primary_url: e.target.value })}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Secondary CTA Text</Label>
                <Input
                  value={cta.cta_secondary_text}
                  onChange={(e) => setCta({ ...cta, cta_secondary_text: e.target.value })}
                />
              </div>
              <div>
                <Label>Secondary CTA Link</Label>
                <Input
                  value={cta.cta_secondary_url}
                  onChange={(e) => setCta({ ...cta, cta_secondary_url: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <Label>Trust Points Checkmarks</Label>
                <Button size="sm" variant="ghost" onClick={addTrustPoint} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Add Point
                </Button>
              </div>
              {cta.metadata.trust_points.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={pt}
                    onChange={(e) => updateTrustPoint(idx, e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeTrustPoint(idx)}
                    className="text-destructive h-8 w-8 p-0 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Animated Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--signal)]" />
              Marketplace Numbers
            </CardTitle>
            <CardDescription>Heading for the numbers on the home page</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Section Headline</Label>
              <Input
                value={stats.title}
                onChange={(e) => setStats({ ...stats, title: e.target.value })}
                placeholder="The marketplace today"
              />
            </div>
            <div>
              <Label>Section Subtitle</Label>
              <Input
                value={stats.description}
                onChange={(e) => setStats({ ...stats, description: e.target.value })}
                placeholder="Building Nepal's most trusted tech accessories marketplace"
              />
            </div>

            <p className="rounded-md border border-[var(--rule)] bg-muted/40 p-3 text-sm text-muted-foreground">
              The numbers are counted from your database: listed products, approved sellers, customers with a
              delivered order, and, once there are five reviews, the share rated 4 stars or more. A number at
              zero is left out.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
