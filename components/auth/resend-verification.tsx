"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"

/** Send the sign-up confirmation email again. Asks for the address if unknown. */
export function ResendVerification({ email }: { email?: string }) {
  const [address, setAddress] = useState(email ?? "")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")

  const resend = async (event: React.FormEvent) => {
    event.preventDefault()
    setStatus("sending")
    const { error } = await createClient().auth.resend({
      type: "signup",
      email: address.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setStatus(error ? "error" : "sent")
  }

  return (
    <form onSubmit={resend} className="space-y-3">
      {!email && (
        <Input
          type="email"
          required
          aria-label="Email address"
          placeholder="you@example.com"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="h-11"
        />
      )}
      <Button type="submit" variant="outline" className="w-full h-11" disabled={status === "sending" || status === "sent"}>
        {status === "sending" ? "Sending…" : "Resend verification email"}
      </Button>
      <p role="status" className="t-meta min-h-4">
        {status === "sent" && "Sent. Check your inbox and spam folder."}
        {status === "error" && "Could not send it just now. Wait a minute and try again."}
      </p>
    </form>
  )
}
