"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"

export function NewsletterForm() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    try {
      const { error } = await createClient().rpc("subscribe_newsletter", { p_email: email })
      if (error) throw error
      toast({ title: "Subscribed!", description: "Thank you for subscribing to our newsletter." })
      setEmail("")
    } catch {
      toast({ title: "Not subscribed", description: "Check the address and try again.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }
  return (
    <form onSubmit={handleSubmit} className="flex gap-2 lg:flex-col">
      <Input
        type="email"
        placeholder="your@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        aria-label="Email address"
        className="flex-1 min-w-0 h-9 lg:flex-none text-sm bg-[var(--paper-sunk)] border-[var(--rule-strong)] text-[var(--ink)] placeholder:text-[var(--ink-3)]"
      />
      <Button type="submit" variant="signal" size="sm" disabled={isLoading} className="h-9 px-4">
        {isLoading ? "..." : "Join"}
      </Button>
    </form>
  )
}
