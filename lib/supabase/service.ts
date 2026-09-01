import { createClient } from "@supabase/supabase-js"

/**
 * Service-role Supabase client (server-only). Bypasses RLS and may only be
 * instantiated in route handlers / server code — NEVER in client components or
 * server actions reachable by user input. Requires the service role key to be
 * set in the environment.
 *
 * Used for payment webhook/redirect callbacks where we must atomically mark an
 * order as paid without trusting the user's RLS context (which must NOT allow
 * users to flip their own payment_status).
 */
export async function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error("Service role client is not configured")
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
