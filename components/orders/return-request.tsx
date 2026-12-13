"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { requestReturn } from "@/lib/actions/returns"

const REASONS = [
  "Arrived damaged",
  "Not working",
  "Wrong item sent",
  "Not as described",
  "Missing parts",
  "Changed my mind",
]

export function ReturnRequestButton({ suborderId, storeName }: { suborderId: string; storeName: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")
  const [sending, setSending] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSending(true)
    const result = await requestReturn(suborderId, reason, details)
    setSending(false)
    if (!result.success) {
      toast({ title: "Return not sent", description: result.error, variant: "destructive" })
      return
    }
    toast({ title: "Return requested", description: "We will review it and get back to you." })
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-2">
          <Undo2 className="h-4 w-4" />
          Request return
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Return items from {storeName}</DialogTitle>
          <DialogDescription>
            This covers everything this seller delivered in this order. Returns are accepted for 7 days after delivery.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="return-reason">Reason</Label>
            <select
              id="return-reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-11 px-3 rounded-sm border border-[var(--rule)] bg-[var(--paper)] text-sm"
            >
              <option value="">Choose a reason</option>
              {REASONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="return-details">Details (optional)</Label>
            <Textarea id="return-details" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <Button type="submit" variant="signal" className="w-full h-11" disabled={sending || !reason}>
            {sending ? "Sending…" : "Send return request"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
