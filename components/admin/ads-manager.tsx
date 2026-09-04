"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ImageUpload } from "@/components/ui/image-upload"
import { useToast } from "@/hooks/use-toast"
import { Save, Plus, Trash2, ChevronsUpDown, Eye, EyeOff, Play, Link2, RotateCcw } from "lucide-react"

interface AdItem {
  id: string
  image_url: string
  link: string
}

interface AdsState {
  id?: string
  section_type: string
  is_active: boolean
  published: boolean
  ads: AdItem[]
}

const MOCK_ADS: AdsState = {
  section_type: "ads",
  is_active: true,
  published: true,
  ads: [
    { id: "ad-1", image_url: "", link: "https://example.com" },
    { id: "ad-2", image_url: "", link: "/blog" },
  ],
}

const newAdId = () => `ad-${Date.now()}`

export function AdsManager() {
  const [ads, setAds] = useState<AdsState>(MOCK_ADS)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const supabase = createBrowserClient()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from("homepage_content")
        .select("*")
        .eq("section_type", "ads")
        .maybeSingle()

      if (error) throw error

      if (data) {
        setAds({
          id: data.id,
          section_type: "ads",
          is_active: data.is_active ?? true,
          published: data.metadata?.published ?? true,
          ads:
            Array.isArray(data.metadata?.ads) && data.metadata.ads.length > 0
              ? data.metadata.ads
              : MOCK_ADS.ads,
        })
      }
    } catch (err) {
      console.error("Error loading ads:", err)
      toast({
        title: "Error",
        description: "Failed to load ads section.",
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
        section_type: "ads",
        metadata: {
          published: ads.published,
          ads: ads.ads,
        },
        is_active: ads.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase
        .from("homepage_content")
        .upsert(payload, { onConflict: "section_type" })

      if (error) throw error

      toast({
        title: "Ads Saved",
        description: "The ad cards have been updated on the storefront.",
      })
    } catch (error: any) {
      console.error("Error saving ads:", error)
      toast({
        title: "Error",
        description: error?.message || "Failed to save ads section.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateAd = (id: string, field: keyof AdItem, value: string) => {
    setAds({
      ...ads,
      ads: ads.ads.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    })
  }

  const addAd = () => {
    setAds({
      ...ads,
      ads: [...ads.ads, { id: newAdId(), image_url: "", link: "" }],
    })
  }

  const removeAd = (id: string) => {
    setAds({ ...ads, ads: ads.ads.filter((a) => a.id !== id) })
  }

  const moveAd = (index: number, dir: -1 | 1) => {
    const next = [...ads.ads]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setAds({ ...ads, ads: next })
  }

  const restoreMock = () => {
    setAds(MOCK_ADS)
  }

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading Ads Section...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <Play className="h-5 w-5 text-[var(--signal)]" />
            Ad Cards
          </h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Image-only promo cards shown beside the offers slider. Each card carries an uploaded image and a custom
            link — an internal Tech Accessories Nepal page or an external website.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={restoreMock}>
            <RotateCcw className="h-4 w-4 mr-1.5" /> Load Mock Data
          </Button>
          <a href="/" target="_blank" className="inline-flex">
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-1.5" /> Live Preview
            </Button>
          </a>
          <Button onClick={handleSave} disabled={isSaving} size="sm">
            <Save className="h-4 w-4 mr-1.5" />
            {isSaving ? "Saving..." : "Save Ads"}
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
            Control whether the ad cards are published and shown on the storefront.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Visible on storefront</p>
                <p className="text-xs text-muted-foreground">Show / hide the whole ad block (is_active)</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ads.is_active}
              onClick={() => setAds({ ...ads, is_active: !ads.is_active })}
              className={`relative h-7 w-12 rounded-full transition-colors ${ads.is_active ? "bg-[var(--brand-green)]" : "bg-[var(--rule-strong)]"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${ads.is_active ? "left-6" : "left-1"}`}
              />
            </button>
          </div>

          <div className="h-px bg-border" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Published</p>
                <p className="text-xs text-muted-foreground">Draft ads are hidden until published</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ads.published}
              onClick={() => setAds({ ...ads, published: !ads.published })}
              className={`relative h-7 w-12 rounded-full transition-colors ${ads.published ? "bg-[var(--signal)]" : "bg-[var(--rule-strong)]"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${ads.published ? "left-6" : "left-1"}`}
              />
            </button>
          </div>

          {(!ads.is_active || !ads.published) && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              The ad cards are currently {!ads.published ? "unpublished (draft)" : !ads.is_active ? "hidden" : ""} and
              will not appear on the storefront until {!ads.published ? "published" : "shown"}.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Ad list */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Ad Cards</CardTitle>
            <CardDescription>
              Each card shows an image and links out. Cards flow side-by-side beside the slider and wrap as more are
              added.
            </CardDescription>
          </div>
          <Button size="sm" onClick={addAd}>
            <Plus className="h-4 w-4 mr-1" /> Add Ad
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {ads.ads.map((ad, idx) => (
            <div key={ad.id} className="p-4 border border-[var(--rule)] rounded-sm bg-muted/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Ad {idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => moveAd(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move ad up"
                  >
                    <ChevronsUpDown className="h-4 w-4 rotate-90" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-destructive"
                    onClick={() => removeAd(ad.id)}
                    disabled={ads.ads.length <= 1}
                    aria-label="Remove ad"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-xs">Ad Image</Label>
                <p className="text-[0.65rem] text-muted-foreground mb-2">
                  The picture shown on the card. Recommended 4:3 ratio.
                </p>
                <ImageUpload
                  label=""
                  value={ad.image_url || ""}
                  onChange={(url) => updateAd(ad.id, "image_url", url)}
                  bucket="images"
                  folder="homepage/ads"
                />
                {ad.image_url && (
                  <div className="relative mt-2 rounded-md overflow-hidden border aspect-[4/3] w-full max-w-sm">
                    <Image src={ad.image_url} alt="Ad preview" fill sizes="384px" className="object-cover" />
                  </div>
                )}
              </div>

              <div>
                <Label className="text-xs">Link</Label>
                <div className="relative">
                  <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={ad.link || ""}
                    onChange={(e) => updateAd(ad.id, "link", e.target.value)}
                    className="h-9 pl-8 text-xs"
                    placeholder="/blog or https://example.com"
                  />
                </div>
                <p className="text-[0.65rem] text-muted-foreground mt-1">
                  External links open in a new tab. Internal paths (e.g. /blog, /products) navigate in-app.
                </p>
              </div>
            </div>
          ))}

          {ads.ads.length === 0 && (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No ad cards yet. Add one to start.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
