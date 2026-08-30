"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CommitmentsManager } from "@/components/admin/commitments-manager"
import { StandardsManager } from "@/components/admin/standards-manager"
import { CtaStatsManager } from "@/components/admin/cta-stats-manager"
import { PoliciesManager } from "@/components/admin/policies-manager"
import { OffersManager } from "@/components/admin/offers-manager"
import { AdsManager } from "@/components/admin/ads-manager"
import { ShieldCheck, Award, Zap, FileText, BadgePercent, Play } from "lucide-react"

export function AdminContent() {
  const [activeTab, setActiveTab] = useState("commitments")

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-5">
        <h1 className="text-2xl font-bold tracking-[-0.02em]">Content Management System</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Dynamically configure and update all storefront marketing sections, images, quality standards, and legal policies.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-2 gap-1 bg-muted md:grid-cols-3 xl:grid-cols-6 w-full h-auto p-1">
          <TabsTrigger value="commitments" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>Commitments</span>
          </TabsTrigger>
          <TabsTrigger value="standards" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <Award className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>Standards</span>
          </TabsTrigger>
          <TabsTrigger value="cta-stats" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <Zap className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>CTA &amp; Stats</span>
          </TabsTrigger>
          <TabsTrigger value="offers" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <BadgePercent className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>Offers</span>
          </TabsTrigger>
          <TabsTrigger value="ads" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <Play className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>Ads</span>
          </TabsTrigger>
          <TabsTrigger value="policies" className="flex items-center gap-2 py-2.5 px-3 justify-start xl:justify-center">
            <FileText className="h-4 w-4 shrink-0 text-[var(--signal)]" />
            <span>Policies</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="commitments" className="m-0 focus-visible:outline-none">
            <CommitmentsManager />
          </TabsContent>

          <TabsContent value="standards" className="m-0 focus-visible:outline-none">
            <StandardsManager />
          </TabsContent>

          <TabsContent value="cta-stats" className="m-0 focus-visible:outline-none">
            <CtaStatsManager />
          </TabsContent>

          <TabsContent value="offers" className="m-0 focus-visible:outline-none">
            <OffersManager />
          </TabsContent>

          <TabsContent value="ads" className="m-0 focus-visible:outline-none">
            <AdsManager />
          </TabsContent>

          <TabsContent value="policies" className="m-0 focus-visible:outline-none">
            <PoliciesManager />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
