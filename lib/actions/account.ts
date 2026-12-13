"use server"

import { createServerClient } from "@/lib/supabase/server"
import { rpcMessage } from "@/lib/rpc-error"

/** Permanently delete the signed-in buyer's account. */
export async function deleteAccount(): Promise<{ success: boolean; error?: string }> {
  const supabase = await createServerClient()
  const { error } = await supabase.rpc("delete_my_account")
  if (error) return { success: false, error: rpcMessage(error, "Could not delete your account") }

  // The user no longer exists, so only clear this browser's session.
  await supabase.auth.signOut({ scope: "local" })
  return { success: true }
}
