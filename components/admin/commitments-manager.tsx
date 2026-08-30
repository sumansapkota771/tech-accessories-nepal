"use client"

import { useState, useEffect } from "react"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Save, Plus, Trash2, ShieldCheck, Eye } from "lucide-react"

interface CommitmentItem {
  label: string
  detail: string
}

interface CommitmentsContent {
  id?: string
  section_type: string
  title: string
  subtitle: string
  description: string
  badge_text: string
  metadata: {
    items: CommitmentItem[]
  }
  is_active: boolean
}

export function CommitmentsManager() {
  const [content, setContent] = useState<CommitmentsContent>({
    section_type: "commitments",
    title: "Engineered for trust across Nepal.",
    subtitle: "Our Commitments",
    description: "We hold ourselves to rigorous standards from sourcing to doorstep fulfillment.",
    badge_text: "Our Commitments",
    metadata: {
      items: [
        {
          label: "100% Certified Authentic",
          detail: "Direct from official distributors with full manufacturer warranty and serial verification. No parallel imports.",
        },
        {
          label: "Same-Day Kathmandu Dispatch",
          detail: "Nationwide 2–4 day express tracked shipping. Cash on delivery available in all 77 districts.",
        },
        {
          label: "7-Day Return Window",
          detail: "Hassle-free inspection window with instant exchange or prompt refund on eligible orders.",
        },
        {
          label: "Real Tech Experts",
          detail: "Our team in Kathmandu verifies compatibility and answers product questions before you commit.",
        },
        {
          label: "Transparent Pricing",
          detail: "Direct import and distributor agreements. No inflated markups — just the genuine market price.",
        },
        {
          label: "eSewa, Khalti & COD",
          detail: "Instant eSewa, Khalti, bank transfer, or secure cash on delivery. Pay how Nepal pays.",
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
        .eq("section_type", "commitments")
        .maybeSingle()

      if (error) throw error

      if (data) {
        setContent({
          id: data.id,
          section_type: data.section_type,
          title: data.title || "",
          subtitle: data.subtitle || "",
          description: data.description || "",
          badge_text: data.badge_text || "Our Commitments",
          metadata: {
            items: data.metadata?.items || [],
          },
          is_active: data.is_active ?? true,
        })
      }
    } catch (error) {
      console.error("Error loading commitments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        section_type: "commitments",
        title: content.title,
        subtitle: content.subtitle,
        description: content.description,
        badge_text: content.badge_text,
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
        title: "Commitments Saved",
        description: "Why Choose Us / Commitments section updated successfully.",
      })
    } catch (error: any) {
      console.error("Error saving commitments:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save commitments",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const addItem = () => {
    setContent({
      ...content,
      metadata: {
        items: [
          ...content.metadata.items,
          { label: "New Commitment Point", detail: "Describe your service commitment detail here." },
        ],
      },
    })
  }

  const removeItem = (idx: number) => {
    setContent({
      ...content,
      metadata: {
        items: content.metadata.items.filter((_, i) => i !== idx),
      },
    })
  }

  const updateItem = (idx: number, field: "label" | "detail", val: string) => {
    const nextItems = [...content.metadata.items]
    nextItems[idx] = { ...nextItems[idx], [field]: val }
    setContent({
      ...content,
      metadata: { items: nextItems },
    })
  }

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading commitments...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--signal)]" />
            Commitments / Why Choose Us Section
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the commitments grid and trust propositions presented across the site.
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
            {isSaving ? "Saving..." : "Save Commitments"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Section Header</CardTitle>
          <CardDescription>Main title and subtitle displayed above the commitments table</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="comm-badge">Badge / Eyebrow Text</Label>
              <Input
                id="comm-badge"
                value={content.badge_text}
                onChange={(e) => setContent({ ...content, badge_text: e.target.value })}
                placeholder="Our Commitments"
              />
            </div>
            <div>
              <Label htmlFor="comm-title">Main Headline</Label>
              <Input
                id="comm-title"
                value={content.title}
                onChange={(e) => setContent({ ...content, title: e.target.value })}
                placeholder="Engineered for trust across Nepal."
              />
            </div>
          </div>
          <div>
            <Label htmlFor="comm-desc">Optional Supporting Description</Label>
            <Textarea
              id="comm-desc"
              value={content.description}
              onChange={(e) => setContent({ ...content, description: e.target.value })}
              placeholder="We hold ourselves to rigorous standards from sourcing to doorstep fulfillment."
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Commitment Points ({content.metadata.items.length})</CardTitle>
              <CardDescription>Individual trust pillars shown in the multi-column list</CardDescription>
            </div>
            <Button onClick={addItem} size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-1.5" /> Add Point
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {content.metadata.items.map((item, idx) => (
            <div key={idx} className="p-4 border border-[var(--rule)] rounded-sm bg-muted/40 space-y-3 relative group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Point #{idx + 1}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(idx)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <Label>Label / Title</Label>
                  <Input
                    value={item.label}
                    onChange={(e) => updateItem(idx, "label", e.target.value)}
                    placeholder="e.g. 100% Certified Authentic"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Detail Description</Label>
                  <Textarea
                    value={item.detail}
                    onChange={(e) => updateItem(idx, "detail", e.target.value)}
                    placeholder="Explain the guarantee or customer benefit..."
                    rows={2}
                  />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
