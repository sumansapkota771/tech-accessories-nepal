"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ShoppingBag, Tag, CheckCircle2, XCircle, Truck, Store } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import type { CartItem } from "@/lib/types"

interface CartSummaryProps {
  items: CartItem[]
}

export function CartSummary({ items }: CartSummaryProps) {
  const [promoCode, setPromoCode] = useState("")
  const [promoStatus, setPromoStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [discount, setDiscount] = useState(0)
  const [promoMessage, setPromoMessage] = useState("")
  const router = useRouter()
  const { toast } = useToast()

  const subtotal = items.reduce((sum, item) => {
    return sum + (item.products?.price || 0) * item.quantity
  }, 0)

  // Group by vendor to estimate per-seller shipping
  const vendorGroups = new Map<string, number>()
  for (const item of items) {
    const vendorId = item.products?.vendor_id || "unknown"
    const vendorSubtotal = vendorGroups.get(vendorId) || 0
    vendorGroups.set(vendorId, vendorSubtotal + (item.products?.price || 0) * item.quantity)
  }

  // Estimate shipping: each vendor charges independently
  let estimatedShipping = 0
  for (const [, vendorSubtotal] of vendorGroups) {
    // Platform default: free above Rs. 5000 per vendor, else Rs. 150
    // Note: actual shipping is calculated server-side using vendor delivery settings
    if (vendorSubtotal < 5000) {
      estimatedShipping += 150
    }
  }

  const tax = Math.round(subtotal * 0.13)
  const discountAmount = Math.round(subtotal * discount)
  const total = subtotal - discountAmount + estimatedShipping + tax

  const handleApplyPromo = async () => {
    setPromoStatus("loading")
    try {
      const res = await fetch("/api/promos/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCode.trim(), subtotal }),
      })
      const data = await res.json()

      if (data.valid) {
        setDiscount(data.discount_rate)
        setPromoStatus("success")
        setPromoMessage(`${Math.round(data.discount_rate * 100)}% discount applied`)
        toast({
          title: "Promo code applied",
          description: `${Math.round(data.discount_rate * 100)}% discount will be applied at checkout.`,
        })
      } else {
        setPromoStatus("error")
        setDiscount(0)
        setPromoMessage(data.error || "Invalid promo code")
      }
    } catch {
      setPromoStatus("error")
      setDiscount(0)
      setPromoMessage("Failed to validate promo code")
    }
  }

  const handleCheckout = () => {
    router.push("/checkout")
  }

  const sellerCount = vendorGroups.size

  return (
    <div className="border border-[var(--rule)] rounded-sm bg-[var(--paper-sunk)] p-5 sm:p-8 lg:sticky lg:top-24">
      <div className="flex items-center gap-2 mb-6">
        <ShoppingBag className="h-5 w-5 text-[var(--ink)]" />
        <h2 className="t-label text-[var(--ink)]">Order Summary</h2>
      </div>

      <div className="space-y-6">
        {/* Seller info */}
        {sellerCount > 1 && (
          <div className="flex items-start gap-2 p-3 bg-[var(--paper)] border border-[var(--rule)] rounded-sm">
            <Store className="h-4 w-4 text-[var(--ink-3)] shrink-0 mt-0.5" />
            <span className="t-meta text-[var(--ink-2)]">
              Items from {sellerCount} different sellers — shipping calculated separately per seller
            </span>
          </div>
        )}

        {/* Promo Code */}
        <div className="space-y-2">
          <Label htmlFor="promo-code" className="t-meta text-[var(--ink)] font-semibold uppercase tracking-wider">
            Promo Code
          </Label>
          <div className="flex gap-2">
            <Input
              id="promo-code"
              placeholder="Enter code"
              value={promoCode}
              onChange={(e) => {
                setPromoCode(e.target.value)
                if (promoStatus !== "idle") {
                  setPromoStatus("idle")
                  setDiscount(0)
                  setPromoMessage("")
                }
              }}
              disabled={promoStatus === "success"}
              className="border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
            />
            {promoStatus === "success" ? (
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  setPromoStatus("idle")
                  setPromoCode("")
                  setDiscount(0)
                  setPromoMessage("")
                }}
                className="border-[var(--rule)] hover:bg-[var(--paper)]"
              >
                <XCircle className="h-4 w-4 text-[var(--critical)]" />
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={handleApplyPromo}
                disabled={promoStatus === "loading" || !promoCode.trim()}
                className="border-[var(--rule)] hover:bg-[var(--paper)]"
              >
                <Tag className="h-4 w-4 text-[var(--ink)]" />
              </Button>
            )}
          </div>
          {promoMessage && (
            <p
              className={`text-xs flex items-center gap-1 font-medium ${
                promoStatus === "success" ? "text-[var(--brand-green)]" : "text-[var(--critical)]"
              }`}
            >
              {promoStatus === "success" ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              {promoMessage}
            </p>
          )}
        </div>

        <div className="h-px bg-[var(--rule)]" />

        {/* Price Breakdown */}
        <div className="space-y-3">
          <div className="flex justify-between t-meta text-[var(--ink-2)]">
            <span>Subtotal ({items.length} items)</span>
            <span className="text-[var(--ink)] font-medium">Rs. {subtotal.toLocaleString()}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between t-meta text-[var(--brand-green)]">
              <span>Promo discount</span>
              <span className="font-semibold">- Rs. {discountAmount.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between t-meta text-[var(--ink-2)]">
            <span className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" />
              Shipping
            </span>
            <span>
              {estimatedShipping === 0 ? (
                <span className="text-[var(--brand-green)] font-semibold uppercase tracking-wider text-[10px]">Free</span>
              ) : (
                <span className="text-[var(--ink)] font-medium">Rs. {estimatedShipping.toLocaleString()}</span>
              )}
            </span>
          </div>
          <div className="flex justify-between t-meta text-[var(--ink-2)]">
            <span>Tax (VAT 13%)</span>
            <span className="text-[var(--ink)] font-medium">Rs. {tax.toLocaleString()}</span>
          </div>
        </div>

        <div className="h-px bg-[var(--rule)]" />

        <div className="flex justify-between items-baseline pt-1">
          <span className="font-semibold text-[var(--ink)]">Total</span>
          <span className="font-display text-2xl font-bold text-[var(--ink)]">Rs. {total.toLocaleString()}</span>
        </div>

        {estimatedShipping > 0 && (
          <p className="t-meta text-[var(--ink-3)] text-[11px] leading-tight mt-[-8px]">
            Final shipping calculated at checkout based on seller locations
          </p>
        )}

        <div className="pt-2 space-y-4">
          <Button onClick={handleCheckout} className="w-full h-12 font-semibold text-sm tracking-wide" size="lg" variant="signal">
            Proceed to Checkout
          </Button>

          <div className="flex flex-col gap-2 items-center text-center">
            <div className="flex items-center gap-4 text-[var(--ink-3)] pt-2">
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wider">SSL Secure</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[var(--rule)]" />
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wider">7-Day Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
