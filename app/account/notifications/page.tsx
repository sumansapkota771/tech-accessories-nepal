import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { AccountPage } from "@/components/account/account-page"
import { VendorNotifications } from "@/components/vendor/vendor-notifications"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Notifications", robots: { index: false } }

export default async function NotificationsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirect=/account/notifications")

  return (
    <AccountPage title="Notifications" intro="Updates about your orders, returns and messages.">
      <VendorNotifications userId={user.id} description="Select one to open it" />
    </AccountPage>
  )
}
