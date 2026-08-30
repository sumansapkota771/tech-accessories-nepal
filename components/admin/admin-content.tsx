"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { HeroContentManager } from "@/components/admin/hero-content-manager"
import { CommitmentsManager } from "@/components/admin/commitments-manager"
import { StandardsManager } from "@/components/admin/standards-manager"
import { CtaStatsManager } from "@/components/admin/cta-stats-manager"
import { PoliciesManager } from "@/components/admin/policies-manager"
import { Sparkles, ShieldCheck, Award, Zap, FileText } from "lucide-react"

export function AdminContent() {
  const [activeTab, setActiveTab] = useState("hero")

  return (
    <div className="space-y-6">
      <div className="border-b pb-4">
        <h1 className="text-2xl font-bold tracking-tight">Content Management System</h1>
        <p className="text-sm text-muted-foreground">
          Dynamically configure and update all storefront marketing sections, images, quality standards, and legal policies.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full h-auto p-1 gap-1">
          <TabsTrigger value="hero" className="flex items-center gap-2 py-2">
            <Sparkles className="h-4 w-4" />
            <span>Hero Section</span>
          </TabsTrigger>
          <TabsTrigger value="commitments" className="flex items-center gap-2 py-2">
            <ShieldCheck className="h-4 w-4" />
            <span>Commitments</span>
          </TabsTrigger>
          <TabsTrigger value="standards" className="flex items-center gap-2 py-2">
            <Award className="h-4 w-4" />
            <span>Standards & Quality</span>
          </TabsTrigger>
          <TabsTrigger value="cta-stats" className="flex items-center gap-2 py-2">
            <Zap className="h-4 w-4" />
            <span>CTA & Stats</span>
          </TabsTrigger>
          <TabsTrigger value="policies" className="flex items-center gap-2 py-2">
            <FileText className="h-4 w-4" />
            <span>Policies (Terms/Privacy/Returns)</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="hero" className="m-0 focus-visible:outline-none">
            <HeroContentManager />
          </TabsContent>

          <TabsContent value="commitments" className="m-0 focus-visible:outline-none">
            <CommitmentsManager />
          </TabsContent>

          <TabsContent value="standards" className="m-0 focus-visible:outline-none">
            <StandardsManager />
          </TabsContent>

          <TabsContent value="cta-stats" className="m-0 focus-visible:outline-none">
            <CtaStatsManager />
          </TabsContent>

          <TabsContent value="policies" className="m-0 focus-visible:outline-none">
            <PoliciesManager />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
