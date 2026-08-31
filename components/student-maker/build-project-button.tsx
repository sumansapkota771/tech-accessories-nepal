"use client"

import { useState } from "react"
import { ShoppingCart, Check } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { notifyCartChanged } from "@/lib/cart-events"
import { cn } from "@/lib/utils"

interface CartLine {
  id: string
  name: string
  quantity?: number
}

interface BuildProjectButtonProps {
  lines: CartLine[]
  label?: string
  className?: string
}

export function BuildProjectButton({ lines, label = "Build this project", className }: BuildProjectButtonProps) {
  const [loading, setLoading] = useState(false)
  const [added, setAdded] = useState(false)
  const { toast } = useToast()

  const handleBuild = async () => {
    if (lines.length === 0) return
    setLoading(true)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to add project parts to your cart.",
          variant: "destructive",
        })
        return
      }

      const { error } = await supabase.from("cart_items").upsert(
        lines.map((line) => ({
          user_id: user.id,
          product_id: line.id,
          quantity: line.quantity ?? 1,
        })),
        { onConflict: "user_id,product_id" },
      )

      if (error) throw error

      notifyCartChanged()
      setAdded(true)
      toast({
        title: "Project parts added",
        description: `${lines.length} part${lines.length === 1 ? "" : "s"} for this build are in your cart.`,
      })
      setTimeout(() => setAdded(false), 1500)
    } catch {
      toast({
        title: "Error",
        description: "Failed to add project parts to cart. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleBuild}
      disabled={loading || added}
      className={cn(
        "inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors",
        added
          ? "bg-[var(--brand-green)]/15 text-[var(--brand-green)] border border-[var(--brand-green)]/30"
          : "bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--secondary)] hover:text-white",
        className,
      )}
    >
      {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
      {added ? "Added to cart" : label}
    </button>
  )
}