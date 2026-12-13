"use client"

import { useState, useEffect, Suspense, lazy } from "react"
import Image from "next/image"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { createBrowserClient } from "@/lib/supabase/client"
import {
  faGauge,
  faChartLine,
  faBoxOpen,
  faTags,
  faStore,
  faShop,
  faCartShopping,
  faUsers,
  faGear,
  faCheckDouble,
  faStar,
  faDollarSign,
  faClipboardList,
  faNewspaper,
  faSearch,
  faFilePen,
  faRotateLeft,
  faTicket,
} from "@fortawesome/free-solid-svg-icons"

const AdminStats = lazy(() => import("./admin-stats").then((m) => ({ default: m.AdminStats })))
const AdminAnalytics = lazy(() => import("./admin-analytics").then((m) => ({ default: m.AdminAnalytics })))
const AdminProducts = lazy(() => import("./admin-products").then((m) => ({ default: m.AdminProducts })))
const AdminQualityControl = lazy(() => import("./admin-quality-control").then((m) => ({ default: m.AdminQualityControl })))
const AdminCategories = lazy(() => import("./admin-categories").then((m) => ({ default: m.AdminCategories })))
const AdminVendors = lazy(() => import("./admin-vendors").then((m) => ({ default: m.AdminVendors })))
const AdminStorefrontTabs = lazy(() => import("./admin-storefront").then((m) => ({ default: m.AdminStorefront })))
const AdminOrders = lazy(() => import("./admin-orders").then((m) => ({ default: m.AdminOrders })))
const AdminReturns = lazy(() => import("./admin-returns").then((m) => ({ default: m.AdminReturns })))
const AdminPromos = lazy(() => import("./admin-promos").then((m) => ({ default: m.AdminPromos })))
const AdminReviews = lazy(() => import("./admin-reviews").then((m) => ({ default: m.AdminReviews })))
const AdminFinance = lazy(() => import("./admin-finance").then((m) => ({ default: m.AdminFinance })))
const AdminUsers = lazy(() => import("./admin-users").then((m) => ({ default: m.AdminUsers })))
const AdminAuditLogs = lazy(() => import("./admin-audit-logs").then((m) => ({ default: m.AdminAuditLogs })))
const AdminSettings = lazy(() => import("./admin-settings").then((m) => ({ default: m.AdminSettings })))
const AdminBlog = lazy(() => import("./admin-blog").then((m) => ({ default: m.AdminBlog })))
const SeoDashboard = lazy(() => import("./seo-dashboard").then((m) => ({ default: m.SeoDashboard })))
const AdminContent = lazy(() => import("./admin-content").then((m) => ({ default: m.AdminContent })))

function TabLoader() {
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
      ))}
    </div>
  )
}

const NAV_ITEMS = [
  { value: "overview", label: "Overview", icon: faGauge },
  { value: "content", label: "Content", icon: faFilePen },
  { value: "analytics", label: "Analytics", icon: faChartLine },
  { value: "products", label: "Products", icon: faBoxOpen },
  { value: "qc", label: "Quality Control", icon: faCheckDouble },
  { value: "categories", label: "Categories", icon: faTags },
  { value: "storefront", label: "Storefront", icon: faShop },
  { value: "vendors", label: "Vendors", icon: faStore },
  { value: "orders", label: "Orders", icon: faCartShopping },
  { value: "returns", label: "Returns", icon: faRotateLeft },
  { value: "promos", label: "Promo Codes", icon: faTicket },
  { value: "reviews", label: "Reviews", icon: faStar },
  { value: "finance", label: "Finance", icon: faDollarSign },
  { value: "users", label: "Users", icon: faUsers },
  { value: "audit", label: "Audit Logs", icon: faClipboardList },
  { value: "blog", label: "Blog", icon: faNewspaper },
  { value: "seo", label: "SEO", icon: faSearch },
  { value: "settings", label: "Settings", icon: faGear },
] as const

type AdminTab = (typeof NAV_ITEMS)[number]["value"]

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "Real-time platform metrics and KPIs" },
  content: { title: "Content Management", subtitle: "Manage hero sections, commitments, standards, images, and policies" },
  analytics: { title: "Analytics", subtitle: "Revenue, orders, and vendor trends" },
  products: { title: "Products", subtitle: "Review and manage every product listing" },
  qc: { title: "Quality Control", subtitle: "Review pending products and manage QC workflow" },
  categories: { title: "Categories", subtitle: "Organize the storefront catalog" },
  storefront: { title: "Storefront", subtitle: "Manage navigation, homepage sections, brands, and maker projects" },
  vendors: { title: "Vendors", subtitle: "Approve applications and manage sellers" },
  orders: { title: "Orders", subtitle: "Track every order across all vendors" },
  returns: { title: "Returns & Refunds", subtitle: "Decide return requests and record refunds" },
  promos: { title: "Promo Codes", subtitle: "Create and switch off discount codes" },
  reviews: { title: "Reviews", subtitle: "Moderate customer reviews and manage reports" },
  finance: { title: "Finance", subtitle: "Platform earnings, commissions, and payouts" },
  users: { title: "Users", subtitle: "Manage buyers, vendors, and administrators" },
  audit: { title: "Audit Logs", subtitle: "Complete record of all platform actions" },
  blog: { title: "Blog", subtitle: "Create and manage blog posts and categories" },
  seo: { title: "SEO", subtitle: "Analyze and optimize search engine performance" },
  settings: { title: "Settings", subtitle: "Admin account and platform information" },
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview")
  const [qcPending, setQcPending] = useState(0)
  const meta = TAB_META[activeTab]

  useEffect(() => {
    const supabase = createBrowserClient()
    let active = true

    const loadQcCount = async () => {
      const { count } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("is_deleted", false)
        .in("product_status", ["pending", "qc_changes_requested"])
      if (active) setQcPending(count ?? 0)
    }

    loadQcCount()
    // Refresh when the admin returns from another tab or re-focuses the window.
    const onFocus = () => loadQcCount()
    window.addEventListener("focus", onFocus)
    return () => {
      active = false
      window.removeEventListener("focus", onFocus)
    }
  }, [activeTab])

  const navItems = NAV_ITEMS.map((item) =>
    item.value === "qc" ? { ...item, badge: qcPending } : item,
  )

  return (
    <DashboardShell
      sidebarHeader={
        <div className="flex items-center gap-2.5 px-4 py-4">
          <Image src="/logo-mark.png" alt="" width={32} height={32} className="h-8 w-8 object-contain shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight truncate">Tech Accessories</p>
            <p className="text-[11px] text-muted-foreground leading-tight">Admin Panel</p>
          </div>
        </div>
      }
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(value) => setActiveTab(value as AdminTab)}
      topbarTitle={meta.title}
      topbarSubtitle={meta.subtitle}
      roleLabel="Administrator"
    >
      <Suspense fallback={<TabLoader />}>
        {activeTab === "overview" && <AdminStats />}
        {activeTab === "content" && <AdminContent />}
        {activeTab === "analytics" && <AdminAnalytics />}
        {activeTab === "products" && <AdminProducts />}
        {activeTab === "qc" && <AdminQualityControl />}
        {activeTab === "categories" && <AdminCategories />}
        {activeTab === "storefront" && <AdminStorefrontTabs />}
        {activeTab === "vendors" && <AdminVendors />}
        {activeTab === "orders" && <AdminOrders />}
        {activeTab === "returns" && <AdminReturns />}
        {activeTab === "promos" && <AdminPromos />}
        {activeTab === "reviews" && <AdminReviews />}
        {activeTab === "finance" && <AdminFinance />}
        {activeTab === "users" && <AdminUsers />}
        {activeTab === "audit" && <AdminAuditLogs />}
        {activeTab === "blog" && <AdminBlog />}
        {activeTab === "seo" && <SeoDashboard />}
        {activeTab === "settings" && <AdminSettings />}
      </Suspense>
    </DashboardShell>
  )
}
