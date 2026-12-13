"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { deleteAccount } from "@/lib/actions/account"

export function DataAndDeletion() {
  const [confirmation, setConfirmation] = useState("")
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const remove = async (event: React.FormEvent) => {
    event.preventDefault()
    setDeleting(true)
    const result = await deleteAccount()
    if (!result.success) {
      setDeleting(false)
      toast({ title: "Account not deleted", description: result.error, variant: "destructive" })
      return
    }
    window.location.assign("/")
  }

  return (
    <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 sm:p-8 space-y-6">
      <h2 className="t-label font-bold uppercase tracking-wider pb-3 border-b border-[var(--rule)]">Your Data</h2>
      <div>
        <p className="t-meta text-[var(--ink-2)] mb-3">Download a copy of your profile, orders, reviews and messages.</p>
        <Button variant="outline" size="sm" asChild>
          <a href="/api/account/export">Download my data</a>
        </Button>
      </div>
      <form onSubmit={remove} className="space-y-3 pt-4 border-t border-[var(--rule)]">
        <p className="t-meta text-[var(--ink-2)]">
          Deleting your account is permanent. Past orders are kept for accounting with your name and address removed.
        </p>
        <Label htmlFor="delete-confirm">Type DELETE to confirm</Label>
        <div className="flex gap-2 flex-wrap">
          <Input
            id="delete-confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="h-10 max-w-48 bg-[var(--paper)]"
            autoComplete="off"
          />
          <Button type="submit" variant="destructive" disabled={confirmation !== "DELETE" || deleting}>
            {deleting ? "Deleting…" : "Delete my account"}
          </Button>
        </div>
      </form>
    </div>
  )
}
