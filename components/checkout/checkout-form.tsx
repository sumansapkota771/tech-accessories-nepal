"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { CreditCard, Truck, MapPin, Clock, Store } from "lucide-react"
import { placeOrder } from "@/lib/actions/checkout"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import type { CartItem } from "@/lib/types"

interface CheckoutFormProps {
  user: User
  items: CartItem[]
}

export function CheckoutForm({ user, items }: CheckoutFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState("cod")
  const [deliveryMethod, setDeliveryMethod] = useState("standard")
  const [termsAccepted, setTermsAccepted] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "Kathmandu",
    postalCode: "",
    notes: "",
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  // Group items by vendor for display
  const vendorGroups = new Map<string, { vendorName: string; itemCount: number }>()
  for (const item of items) {
    const vendor = item.products?.vendors
    if (vendor && "store_name" in vendor) {
      const vendorId = item.products?.vendor_id || "unknown"
      const existing = vendorGroups.get(vendorId)
      if (existing) {
        existing.itemCount += item.quantity
      } else {
        vendorGroups.set(vendorId, {
          vendorName: (vendor as { store_name: string }).store_name,
          itemCount: item.quantity,
        })
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!termsAccepted) {
      toast({
        title: "Terms required",
        description: "Please accept the terms and conditions to continue.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const result = await placeOrder(formData, paymentMethod, deliveryMethod, formData.notes)

      if (!result.success || !result.orderId) {
        throw new Error(result.error || "Failed to place order")
      }

      toast({
        title: "Order placed successfully!",
        description: "You will receive a confirmation shortly.",
      })

      router.push(`/orders/${result.orderId}`)
    } catch (error) {
      console.error("Checkout error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to place order. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Multi-vendor notice */}
      {vendorGroups.size > 1 && (
        <div className="flex items-start gap-3 p-4 rounded-sm bg-[var(--paper-sunk)] border border-[var(--rule)]">
          <Store className="h-4 w-4 text-[var(--ink-3)] mt-0.5 shrink-0" strokeWidth={1.5} />
          <p className="t-meta text-[var(--ink-2)]">
            Your order includes items from {vendorGroups.size} sellers. Each seller ships independently.
          </p>
        </div>
      )}

      {/* Delivery Address */}
      <div className="space-y-5">
        <div className="pb-3 border-b border-[var(--rule)] flex items-center gap-2">
          <Truck className="h-4 w-4 text-[var(--signal)]" strokeWidth={1.5} />
          <h2 className="t-label text-[var(--ink)] font-bold uppercase tracking-wider">Delivery Address</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="t-label text-[var(--ink)]">Full Name *</Label>
            <Input
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              required
              placeholder="Your full name"
              className="h-12 border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone" className="t-label text-[var(--ink)]">Phone Number *</Label>
            <Input
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              required
              placeholder="+977 98XXXXXXXX"
              className="h-12 border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="address" className="t-label text-[var(--ink)]">Street Address *</Label>
          <Textarea
            id="address"
            name="address"
            value={formData.address}
            onChange={handleInputChange}
            placeholder="Street address, building, apartment number"
            required
            rows={3}
            className="resize-none min-h-[100px] border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="city" className="t-label text-[var(--ink)]">City *</Label>
            <Input
              id="city"
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              required
              className="h-12 border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postalCode" className="t-label text-[var(--ink)]">Postal Code</Label>
            <Input
              id="postalCode"
              name="postalCode"
              value={formData.postalCode}
              onChange={handleInputChange}
              placeholder="Optional"
              className="h-12 border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notes" className="t-label text-[var(--ink)]">Order Notes <span className="t-meta font-normal text-[var(--ink-3)]">(Optional)</span></Label>
          <Textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Special instructions, landmark, or delivery notes"
            rows={2}
            className="resize-none min-h-[80px] border-[var(--rule)] bg-[var(--paper)] focus-visible:ring-[var(--ink)]"
          />
        </div>
      </div>

      {/* Delivery Method */}
      <div className="space-y-4">
        <div className="pb-3 border-b border-[var(--rule)] flex items-center gap-2">
          <Truck className="h-4 w-4 text-[var(--signal)]" strokeWidth={1.5} />
          <h2 className="t-label text-[var(--ink)] font-bold uppercase tracking-wider">Delivery Method</h2>
        </div>

        <RadioGroup value={deliveryMethod} onValueChange={setDeliveryMethod} className="space-y-2.5">
          {[
            {
              value: "standard",
              label: "Standard Delivery",
              desc: "3–5 business days · Rs. 150 (free above Rs. 5,000)",
              icon: Truck,
            },
            {
              value: "express",
              label: "Express Delivery",
              desc: "1–2 business days · +Rs. 250 per seller",
              icon: Clock,
            },
            {
              value: "self_pickup",
              label: "Self Pickup",
              desc: "Collect from seller location · Free",
              icon: Store,
            },
          ].map((opt) => (
            <label
              key={opt.value}
              htmlFor={`delivery-${opt.value}`}
              className={`flex items-center gap-4 p-4 rounded-sm border cursor-pointer transition-all ${
                deliveryMethod === opt.value
                  ? "border-[var(--ink)] bg-[var(--paper-raised)]"
                  : "border-[var(--rule)] hover:border-[var(--rule-strong)] bg-[var(--paper-sunk)]"
              }`}
            >
              <RadioGroupItem value={opt.value} id={`delivery-${opt.value}`} />
              <opt.icon className="h-4 w-4 text-[var(--ink-3)] shrink-0" strokeWidth={1.5} />
              <div className="flex-1">
                <p className="t-label text-[var(--ink)] font-semibold">{opt.label}</p>
                <p className="t-meta text-[var(--ink-2)] mt-0.5">{opt.desc}</p>
              </div>
            </label>
          ))}
        </RadioGroup>
      </div>

      {/* Payment Method */}
      <div className="space-y-4">
        <div className="pb-3 border-b border-[var(--rule)] flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[var(--signal)]" strokeWidth={1.5} />
          <h2 className="t-label text-[var(--ink)] font-bold uppercase tracking-wider">Payment Method</h2>
        </div>

        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-2.5">
          <label
            htmlFor="payment-cod"
            className={`flex items-center gap-4 p-4 rounded-sm border cursor-pointer transition-all ${
              paymentMethod === "cod"
                ? "border-[var(--ink)] bg-[var(--paper-raised)]"
                : "border-[var(--rule)] hover:border-[var(--rule-strong)] bg-[var(--paper-sunk)]"
            }`}
          >
            <RadioGroupItem value="cod" id="payment-cod" />
            <MapPin className="h-4 w-4 text-[var(--ink-3)] shrink-0" strokeWidth={1.5} />
            <div className="flex-1">
              <p className="t-label text-[var(--ink)] font-semibold">Cash on Delivery</p>
              <p className="t-meta text-[var(--ink-2)] mt-0.5">Pay when your order arrives</p>
            </div>
          </label>

          <div className="flex items-center gap-4 p-4 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] opacity-50">
            <RadioGroupItem value="online" id="payment-online" disabled />
            <CreditCard className="h-4 w-4 text-[var(--ink-3)] shrink-0" strokeWidth={1.5} />
            <div className="flex-1">
              <p className="t-label text-[var(--ink)] font-semibold">Online Payment</p>
              <p className="t-meta text-[var(--ink-3)] mt-0.5">Coming soon — eSewa, Khalti, Bank Transfer</p>
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* Terms */}
      <div className="flex items-start gap-3 p-4 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)]">
        <Checkbox
          id="terms"
          checked={termsAccepted}
          onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
          className="mt-0.5"
        />
        <Label htmlFor="terms" className="t-body text-sm text-[var(--ink-2)] cursor-pointer leading-relaxed">
          I agree to the{" "}
          <a href="/about" className="text-[var(--signal-ink)] underline" target="_blank" rel="noopener noreferrer">
            terms and conditions
          </a>{" "}
          and confirm my shipping information is correct. I understand each seller may have different delivery timelines.
        </Label>
      </div>

      <Button
        type="submit"
        variant="signal"
        className="w-full h-12 sm:h-14 min-h-11 text-base font-semibold tracking-wide"
        size="lg"
        disabled={isLoading || !termsAccepted}
      >
        {isLoading ? "Processing Order…" : "Place Order"}
      </Button>
    </form>
  )
}
