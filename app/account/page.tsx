import { redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { AccountSidebar } from "@/components/account/account-sidebar"
import { AccountOverview } from "@/components/account/account-overview"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your account, track orders, and view your wishlist.",
  alternates: { canonical: getCanonicalUrl("/account") },
}

export default async function AccountPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/account")
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-8 lg:py-14 overflow-x-clip">
          {/* Page Header */}
          <div className="mb-8 lg:mb-10 pb-6 lg:pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-1.5">Member Portal</p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              My Account
            </h1>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start min-w-0">
            <div className="lg:col-span-3 lg:sticky lg:top-24">
              <AccountSidebar />
            </div>
            <div className="lg:col-span-9 min-w-0">
              <AccountOverview user={user} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
