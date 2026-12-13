import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { VendorDashboard } from "@/components/vendor/vendor-dashboard"
import type { Vendor } from "@/lib/types"

export default async function VendorPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/vendor")
  }

  const { data: vendor } = await supabase.rpc("vendor_records", { p_user_id: user.id }).maybeSingle<Vendor>()

  if (!vendor || vendor.status !== "approved") {
    redirect("/vendor/onboarding")
  }

  return (
    <div className="min-h-screen bg-background">
      <VendorDashboard vendor={vendor} userId={user.id} />
    </div>
  )
}
