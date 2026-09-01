"use client"

import { useState, useEffect } from "react"
import { createBrowserClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Save, Plus, Trash2, FileText, Eye } from "lucide-react"

interface PolicySection {
  heading: string
  content: string
}

interface PolicyDocument {
  id?: string
  section_type: "privacy" | "terms" | "returns"
  title: string
  subtitle: string
  description: string
  metadata: {
    last_updated: string
    sections: PolicySection[]
  }
  is_active: boolean
}

const DEFAULT_POLICIES: Record<string, PolicyDocument> = {
  privacy: {
    section_type: "privacy",
    title: "Privacy Policy",
    subtitle: "How we protect and manage your personal data at Tech Accessories Nepal",
    description:
      "We respect your privacy and are committed to safeguarding your personal data in accordance with Nepal laws and modern digital security best practices.",
    metadata: {
      last_updated: "2026-08-28",
      sections: [
        {
          heading: "1. Information We Collect",
          content:
            "We collect information you provide directly to us when you create an account, make a purchase, apply as a vendor, or communicate with our support team. This includes your name, email address, phone number, shipping and delivery address, and payment confirmation details.",
        },
        {
          heading: "2. How We Use Your Information",
          content:
            "Your personal data is used exclusively to fulfill orders, process payments via eSewa, Khalti, or Cash on Delivery, coordinate express shipping across Nepal, provide order status updates, prevent fraudulent transactions, and improve customer support.",
        },
        {
          heading: "3. Data Security and Sharing",
          content:
            "We do not sell, rent, or trade your personal information. We only share necessary delivery details with our verified logistics partners to ensure prompt package dispatch to your address. All payment processing is securely encrypted.",
        },
        {
          heading: "4. Your Rights and Preferences",
          content:
            "You have the right to access, update, or request deletion of your personal account data at any time through your account settings or by contacting our Kathmandu support team at support@techaccessoriesnepal.com.",
        },
      ],
    },
    is_active: true,
  },
  terms: {
    section_type: "terms",
    title: "Terms of Service",
    subtitle: "Terms governing the use of Tech Accessories Nepal platform and services",
    description:
      "By accessing or purchasing from Tech Accessories Nepal, you agree to comply with these terms, conditions, and store policies.",
    metadata: {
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
    },
    is_active: true,
  },
  returns: {
    section_type: "returns",
    title: "Returns & Refund Policy",
    subtitle: "Simple, transparent 7-day inspection and return guidelines",
    description:
      "Our return and exchange process is engineered for peace of mind. We stand behind the authenticity and quality of every product we ship.",
    metadata: {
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
    },
    is_active: true,
  },
}

export function PoliciesManager() {
  const [activePolicy, setActivePolicy] = useState<"privacy" | "terms" | "returns">("privacy")
  const [policies, setPolicies] = useState<Record<string, PolicyDocument>>(DEFAULT_POLICIES)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const supabase = createBrowserClient()

  useEffect(() => {
    loadPolicies()
  }, [])

  const loadPolicies = async () => {
    try {
      const { data, error } = await supabase
        .from("homepage_content")
        .select("*")
        .in("section_type", ["privacy", "terms", "returns"])

      if (error) throw error

      if (data && data.length > 0) {
        const nextPolicies = { ...DEFAULT_POLICIES }
        data.forEach((row: any) => {
          if (row.section_type in nextPolicies) {
            nextPolicies[row.section_type] = {
              id: row.id,
              section_type: row.section_type,
              title: row.title || DEFAULT_POLICIES[row.section_type].title,
              subtitle: row.subtitle || DEFAULT_POLICIES[row.section_type].subtitle,
              description: row.description || DEFAULT_POLICIES[row.section_type].description,
              metadata: {
                last_updated: row.metadata?.last_updated || new Date().toISOString().split("T")[0],
                sections: row.metadata?.sections || DEFAULT_POLICIES[row.section_type].metadata.sections,
              },
              is_active: row.is_active ?? true,
            }
          }
        })
        setPolicies(nextPolicies)
      }
    } catch (err) {
      console.error("Error loading policies:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveCurrent = async () => {
    const current = policies[activePolicy]
    setIsSaving(true)
    try {
      const payload = {
        section_type: current.section_type,
        title: current.title,
        subtitle: current.subtitle,
        description: current.description,
        metadata: current.metadata,
        is_active: current.is_active,
        updated_at: new Date().toISOString(),
      }

      if (current.id) {
        const { error } = await supabase
          .from("homepage_content")
          .update(payload)
          .eq("id", current.id)
        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from("homepage_content")
          .upsert(payload, { onConflict: "section_type" })
          .select()
          .single()
        if (error) throw error
        if (data) {
          setPolicies((prev) => ({
            ...prev,
            [activePolicy]: { ...prev[activePolicy], id: data.id },
          }))
        }
      }

      toast({
        title: "Policy Saved",
        description: `${current.title} has been updated successfully.`,
      })
    } catch (error: any) {
      console.error("Error saving policy:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save policy",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateCurrentField = (field: "title" | "subtitle" | "description", val: string) => {
    setPolicies((prev) => ({
      ...prev,
      [activePolicy]: {
        ...prev[activePolicy],
        [field]: val,
      },
    }))
  }

  const updateLastUpdated = (val: string) => {
    setPolicies((prev) => ({
      ...prev,
      [activePolicy]: {
        ...prev[activePolicy],
        metadata: {
          ...prev[activePolicy].metadata,
          last_updated: val,
        },
      },
    }))
  }

  const addSection = () => {
    const curr = policies[activePolicy]
    setPolicies((prev) => ({
      ...prev,
      [activePolicy]: {
        ...curr,
        metadata: {
          ...curr.metadata,
          sections: [
            ...curr.metadata.sections,
            { heading: `${curr.metadata.sections.length + 1}. New Clause / Section`, content: "Provide policy details here..." },
          ],
        },
      },
    }))
  }

  const removeSection = (index: number) => {
    const curr = policies[activePolicy]
    setPolicies((prev) => ({
      ...prev,
      [activePolicy]: {
        ...curr,
        metadata: {
          ...curr.metadata,
          sections: curr.metadata.sections.filter((_, i) => i !== index),
        },
      },
    }))
  }

  const updateSection = (index: number, field: "heading" | "content", val: string) => {
    const curr = policies[activePolicy]
    const nextSections = [...curr.metadata.sections]
    nextSections[index] = { ...nextSections[index], [field]: val }
    setPolicies((prev) => ({
      ...prev,
      [activePolicy]: {
        ...curr,
        metadata: { ...curr.metadata, sections: nextSections },
      },
    }))
  }

  const current = policies[activePolicy]

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading policies...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] flex items-center gap-2">
            <FileText className="h-5 w-5 text-[var(--signal)]" />
            Terms, Privacy &amp; Returns Policy Manager
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit and maintain all consumer legal documents and storefront policies dynamically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`/${activePolicy}`} target="_blank" className="inline-flex items-center gap-1.5">
              <Eye className="h-4 w-4" /> Live Page Preview
            </a>
          </Button>
          <Button onClick={handleSaveCurrent} disabled={isSaving} size="sm">
            <Save className="h-4 w-4 mr-1.5" />
            {isSaving ? "Saving..." : `Save ${current.title}`}
          </Button>
        </div>
      </div>

      <Tabs
        value={activePolicy}
        onValueChange={(val) => setActivePolicy(val as "privacy" | "terms" | "returns")}
        className="w-full"
      >
        <TabsList className="grid grid-cols-3 max-w-md">
          <TabsTrigger value="privacy">Privacy Policy</TabsTrigger>
          <TabsTrigger value="terms">Terms of Service</TabsTrigger>
          <TabsTrigger value="returns">Returns & Refunds</TabsTrigger>
        </TabsList>

        <div className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{current.title} Header Information</CardTitle>
              <CardDescription>Primary page headings, introductory summary, and last effective revision date</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Page Document Title</Label>
                  <Input
                    value={current.title}
                    onChange={(e) => updateCurrentField("title", e.target.value)}
                    placeholder="Privacy Policy"
                  />
                </div>
                <div>
                  <Label>Last Updated Date (YYYY-MM-DD or readable)</Label>
                  <Input
                    value={current.metadata.last_updated}
                    onChange={(e) => updateLastUpdated(e.target.value)}
                    placeholder="2026-08-28"
                  />
                </div>
              </div>

              <div>
                <Label>Subtitle / Subheading</Label>
                <Input
                  value={current.subtitle}
                  onChange={(e) => updateCurrentField("subtitle", e.target.value)}
                  placeholder="Summary banner"
                />
              </div>

              <div>
                <Label>Preamble / Introduction</Label>
                <Textarea
                  value={current.description}
                  onChange={(e) => updateCurrentField("description", e.target.value)}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Policy Clauses & Sections ({current.metadata.sections.length})</CardTitle>
                  <CardDescription>Structured paragraphs and clauses rendered on the public page</CardDescription>
                </div>
                <Button onClick={addSection} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-1.5" /> Add Clause
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {current.metadata.sections.map((sec, idx) => (
                <div key={idx} className="p-4 border border-[var(--rule)] rounded-sm bg-muted/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Section #{idx + 1}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSection(idx)}
                      className="text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div>
                    <Label>Clause Heading</Label>
                    <Input
                      value={sec.heading}
                      onChange={(e) => updateSection(idx, "heading", e.target.value)}
                      placeholder="e.g. 1. Information We Collect"
                    />
                  </div>
                  <div>
                    <Label>Clause Content</Label>
                    <Textarea
                      value={sec.content}
                      onChange={(e) => updateSection(idx, "content", e.target.value)}
                      rows={4}
                      placeholder="Detailed terms, conditions, or disclosures..."
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </Tabs>
    </div>
  )
}
