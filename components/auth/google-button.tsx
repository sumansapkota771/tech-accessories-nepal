"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { getPostLoginPath, lastPage } from "@/lib/auth-redirect"

/** Sign in or sign up with Google. `/auth/callback` finishes the login and redirects by role. */
export function GoogleButton({ redirect = null }: { redirect?: string | null }) {
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const signIn = async () => {
    setIsLoading(true)
    const { origin } = window.location
    const next = getPostLoginPath(null, [redirect, lastPage()], origin)
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    // On success the browser leaves for Google, so there is nothing more to do.
    if (error) {
      toast({ title: "Google sign in failed", description: error.message, variant: "destructive" })
      setIsLoading(false)
    }
  }

  return (
    <Button type="button" variant="outline" className="w-full" onClick={signIn} disabled={isLoading}>
      {isLoading ? "Opening Google..." : "Continue with Google"}
    </Button>
  )
}
