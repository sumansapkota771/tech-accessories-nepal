import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { AccountPage } from "@/components/account/account-page"
import { AddressBook } from "@/components/account/address-book"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Addresses", robots: { index: false } }

export default async function AddressesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirect=/account/addresses")

  return (
    <AccountPage title="Addresses" intro="Saved delivery addresses you can pick at checkout.">
      <AddressBook userId={user.id} />
    </AccountPage>
  )
}
