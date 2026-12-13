"use client"

import { useState } from "react"
import { CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { initiatePayment } from "@/lib/actions/payments"
import { redirectToGateway } from "@/lib/payments/redirect"

/** Retry online payment for an order that is still unpaid. */
export function PayNowButton({ orderId, provider }: { orderId: string; provider: string }) {
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const pay = async () => {
    setLoading(true)
    const result = await initiatePayment(orderId, provider)
    if (result.success && redirectToGateway(result)) return
    setLoading(false)
    toast({ title: "Payment not started", description: result.error, variant: "destructive" })
  }

  return (
    <Button variant="signal" onClick={pay} disabled={loading} className="flex items-center gap-2">
      <CreditCard className="h-4 w-4" />
      {loading ? "Connecting…" : `Pay now with ${provider === "esewa" ? "eSewa" : "Khalti"}`}
    </Button>
  )
}
