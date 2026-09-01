"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { createBrowserClient } from "@/lib/supabase/client"
import {
  Users,
  Store,
  Clock,
  Package,
  ClipboardCheck,
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Wallet,
  Star,
  Flag,
  Loader2,
  RefreshCw,
} from "lucide-react"

interface DashboardStats {
  totalBuyers: number
  activeSellers: number
  pendingSellers: number
  totalProducts: number
  pendingQc: number
  totalOrders: number
  revenue: number
  gmv: number
  platformFees: number
  pendingPayouts: number
  totalReviews: number
  pendingReports: number
}

function formatRs(amount: number) {
  if (amount >= 10000000) return `Rs. ${(amount / 10000000).toFixed(1)}Cr`
  if (amount >= 100000) return `Rs. ${(amount / 100000).toFixed(1)}L`
  return `Rs. ${amount.toLocaleString("en-NP")}`
}

export function AdminStats() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createBrowserClient()

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    setLoading(true)
    setError(null)
    try {
      const [
        buyersResult,
        vendorsResult,
        pendingVendorsResult,
        productsResult,
        pendingQcResult,
        ordersResult,
        subordersResult,
        payoutsResult,
        reviewsResult,
        reportsResult,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "user"),
        supabase
          .from("vendors")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved")
          .eq("is_deleted", false),
        supabase
          .from("vendors")
          .select("id", { count: "exact", head: true })
          .in("status", ["pending", "under_review"]),
        supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("is_deleted", false),
        supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("product_status", "pending")
          .eq("is_deleted", false),
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("suborders")
          .select("subtotal, commission_amount, delivery_charge"),
        supabase
          .from("payouts")
          .select("id", { count: "exact", head: true })
          .in("status", ["pending", "approved"]),
        supabase
          .from("reviews")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("review_reports")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
      ])

      const suborders = subordersResult.data || []
      const revenue = suborders.reduce(
        (sum: number, s: { subtotal: number }) => sum + (Number(s.subtotal) || 0),
        0,
      )
      const platformFees = suborders.reduce(
        (sum: number, s: { commission_amount: number }) => sum + (Number(s.commission_amount) || 0),
        0,
      )
      const gmv =
        revenue +
        platformFees +
        suborders.reduce(
          (sum: number, s: { delivery_charge: number }) => sum + (Number(s.delivery_charge) || 0),
          0,
        )

      setStats({
        totalBuyers: buyersResult.count || 0,
        activeSellers: vendorsResult.count || 0,
        pendingSellers: pendingVendorsResult.count || 0,
        totalProducts: productsResult.count || 0,
        pendingQc: pendingQcResult.count || 0,
        totalOrders: ordersResult.count || 0,
        revenue,
        gmv,
        platformFees,
        pendingPayouts: payoutsResult.count || 0,
        totalReviews: reviewsResult.count || 0,
        pendingReports: reportsResult.count || 0,
      })
    } catch (err) {
      console.error("Failed to fetch stats:", err)
      setError("Failed to load dashboard stats")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="h-3 w-20 bg-muted animate-pulse rounded" />
                  <div className="h-7 w-24 bg-muted animate-pulse rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground mb-3">{error}</p>
          <button
            onClick={fetchStats}
            className="text-sm text-primary hover:underline inline-flex items-center gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </CardContent>
      </Card>
    )
  }

  if (!stats) return null

  const metrics = [
    {
      label: "Total Buyers",
      value: stats.totalBuyers.toLocaleString(),
      icon: Users,
    },
    {
      label: "Active Sellers",
      value: stats.activeSellers.toLocaleString(),
      icon: Store,
    },
    {
      label: "Pending Sellers",
      value: stats.pendingSellers.toLocaleString(),
      icon: Clock,
      badge: stats.pendingSellers > 0 ? "action" : undefined,
    },
    {
      label: "Products",
      value: stats.totalProducts.toLocaleString(),
      icon: Package,
    },
    {
      label: "Pending QC",
      value: stats.pendingQc.toLocaleString(),
      icon: ClipboardCheck,
      badge: stats.pendingQc > 0 ? "action" : undefined,
    },
    {
      label: "Orders",
      value: stats.totalOrders.toLocaleString(),
      icon: ShoppingCart,
    },
    {
      label: "Revenue",
      value: formatRs(stats.revenue),
      icon: TrendingUp,
      isHero: true,
    },
    {
      label: "GMV",
      value: formatRs(stats.gmv),
      icon: DollarSign,
      isHero: true,
    },
    {
      label: "Platform Fees",
      value: formatRs(stats.platformFees),
      icon: Wallet,
      isHero: true,
    },
    {
      label: "Pending Payouts",
      value: stats.pendingPayouts.toLocaleString(),
      icon: DollarSign,
      badge: stats.pendingPayouts > 0 ? "action" : undefined,
    },
    {
      label: "Reviews",
      value: stats.totalReviews.toLocaleString(),
      icon: Star,
    },
    {
      label: "Pending Reports",
      value: stats.pendingReports.toLocaleString(),
      icon: Flag,
      badge: stats.pendingReports > 0 ? "action" : undefined,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Content Management Quick Action Banner */}
      <div className="p-5 rounded-lg border border-[var(--rule)] bg-gradient-to-r from-[var(--signal)]/10 via-[var(--paper-sunk)] to-[var(--brand-green)]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--ink)] flex items-center gap-2">
            <span>🎨 Storefront Content & Policy Management</span>
          </h3>
          <p className="text-sm text-[var(--ink-2)] mt-0.5">
            Edit hero banners, brand images, why choose us commitments, quality standards, and legal policies (Privacy, Terms, Returns).
          </p>
        </div>
        <a
          href="/admin/content"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--ink)] text-[var(--paper)] text-sm font-semibold hover:opacity-90 transition-opacity shrink-0"
        >
          Open Content Editor →
        </a>
      </div>

      <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
        <div>
          <p className="t-meta text-[var(--ink-2)]">
            Real-time platform metrics &amp; operational telemetry
          </p>
        </div>
        <button
          type="button"
          onClick={fetchStats}
          className="t-meta text-[var(--signal-ink)] hover:underline inline-flex items-center gap-1.5"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh telemetry
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className={`p-5 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] transition-all hover:border-[var(--rule-strong)] ${
              m.isHero ? "bg-[var(--paper-raised)]" : ""
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="t-meta font-semibold uppercase tracking-wider text-[var(--ink-3)]">
                {m.label}
              </span>
              <div className="w-7 h-7 rounded-sm bg-[var(--paper)] border border-[var(--rule)] flex items-center justify-center text-[var(--ink-2)]">
                <m.icon className="h-3.5 w-3.5" strokeWidth={1.5} />
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-2xl font-bold text-[var(--ink)] tabular-nums tracking-tight">
                {m.value}
              </p>
              {m.badge && (
                <span className="px-2 py-0.5 rounded-sm text-[0.6875rem] font-bold uppercase tracking-wider bg-[var(--caution)]/15 text-[var(--caution)] border border-[var(--caution)]/30">
                  Action
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

