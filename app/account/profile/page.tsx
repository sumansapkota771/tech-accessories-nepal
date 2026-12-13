import { redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { AccountSidebar } from "@/components/account/account-sidebar"
import { ProfileForm } from "@/components/account/profile-form"
import { createClient } from "@/lib/supabase/server"

export default async function ProfilePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/account/profile")
  }

  // Get user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-10 lg:py-14 overflow-x-clip">
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Member Portal</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              Profile Settings
            </h1>
            <p className="t-body text-base text-[var(--ink-2)] mt-1">
              Update your personal contact details, default shipping address, and account credentials.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start min-w-0">
            <div className="lg:col-span-3 lg:sticky lg:top-24">
              <AccountSidebar />
            </div>
            <div className="lg:col-span-9 min-w-0">
              <ProfileForm user={user} profile={profile} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

