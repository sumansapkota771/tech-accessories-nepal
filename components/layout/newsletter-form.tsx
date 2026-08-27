"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"

export function NewsletterForm() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    try {
      const existing = JSON.parse(localStorage.getItem("newsletter_emails") || "[]")
      if (!existing.includes(email)) {
        existing.push(email)
        localStorage.setItem("newsletter_emails", JSON.stringify(existing))
      }
      toast({
        title: "Subscribed!",
        description: "Thank you for subscribing to our newsletter.",
      })
      setEmail("")
    } catch {
      toast({
        title: "Subscribed!",
        description: "Thank you for subscribing to our newsletter.",
      })
      setEmail("")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        type="email"
        placeholder="your@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        className="flex-1 h-8 text-sm bg-background/10 border-background/10 text-background placeholder:text-background/30 focus:border-background/30"
      />
      <Button type="submit" size="sm" disabled={isLoading} className="h-8 px-3 text-xs bg-primary text-primary-foreground hover:bg-primary/90">
        {isLoading ? "..." : "Join"}
      </Button>
    </form>
  )
}
