"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { reviewReturn } from "@/lib/actions/returns"
import { createClient } from "@/lib/supabase/client"
import { formatNPR } from "@/lib/currency"
import type { ReturnRequest } from "@/lib/types"

type Row = ReturnRequest & {
  orders: { payment_method: string | null; shipping_address: Record<string, string> } | null
  suborders: { vendors: { store_name: string } | null } | null
}

const needsAction = (row: Row) => row.status === "pending" || row.status === "approved"

export function AdminReturns() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [showAll, setShowAll] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("return_requests")
      .select("*, orders(payment_method, shipping_address), suborders(vendors(store_name))")
      .order("created_at", { ascending: false })
      .limit(200)
    if (error) console.error("Failed to load returns:", error)
    setRows((data as unknown as Row[]) ?? [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (!rows) return <div className="h-32 bg-muted animate-pulse rounded-lg" />
  const visible = showAll ? rows : rows.filter(needsAction)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">
          Refunds are sent by you (bank or wallet). Record the transfer reference here once the money has gone.
        </p>
        <Button variant="outline" size="sm" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show open only" : "Show all"}
        </Button>
      </div>
      {visible.length === 0 && <p className="text-center py-10 text-muted-foreground">No requests to show.</p>}
      {visible.map((row) => (
        <ReturnCard key={row.id} row={row} onDone={load} />
      ))}
    </div>
  )
}

function ReturnCard({ row, onDone }: { row: Row; onDone: () => Promise<void> }) {
  const [notes, setNotes] = useState("")
  const [reference, setReference] = useState("")
  const [restock, setRestock] = useState(false)
  const [busy, setBusy] = useState(false)
  const { toast } = useToast()

  const canRefund =
    (row.kind === "return" && row.status === "approved") || (row.kind === "cancellation" && row.status === "pending")
  const canDecide = row.kind === "return" && row.status === "pending"

  const act = async (action: "approve" | "reject" | "refund") => {
    setBusy(true)
    const result = await reviewReturn(row.id, action, { notes, reference, restock })
    setBusy(false)
    if (!result.success) {
      toast({ title: "Not saved", description: result.error, variant: "destructive" })
      return
    }
    toast({ title: "Saved" })
    await onDone()
  }

  const buyer = row.orders?.shipping_address

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="font-medium">
              {row.kind === "return" ? "Return" : "Refund after cancellation"} ·{" "}
              <Link href={`/orders/${row.order_id}`} className="underline">
                Order #{row.order_id.slice(-8).toUpperCase()}
              </Link>
            </p>
            <p className="text-sm text-muted-foreground">
              {[row.suborders?.vendors?.store_name, buyer?.full_name, buyer?.phone, row.orders?.payment_method]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{formatNPR(row.refund_amount)}</p>
            <Badge variant="outline" className="capitalize">{row.status}</Badge>
          </div>
        </div>
        <p className="text-sm">
          {row.reason}
          {row.details && <span className="text-muted-foreground">: {row.details}</span>}
        </p>
        {row.refund_reference && <p className="text-sm">Refund reference: {row.refund_reference}</p>}
        {row.admin_notes && <p className="text-sm text-muted-foreground">Note: {row.admin_notes}</p>}

        {(canDecide || canRefund) && (
          <div className="space-y-3 border-t pt-3">
            <Input
              aria-label="Note to the buyer"
              placeholder="Note (shown to the buyer if rejected)"
              value={notes}
              maxLength={1000}
              onChange={(e) => setNotes(e.target.value)}
            />
            {canRefund && (
              <>
                <Input
                  aria-label="Refund transaction reference"
                  placeholder="Refund transaction reference"
                  value={reference}
                  maxLength={100}
                  onChange={(e) => setReference(e.target.value)}
                />
                {row.kind === "return" && (
                  <div className="flex items-center gap-2">
                    <Checkbox id={`restock-${row.id}`} checked={restock} onCheckedChange={(v) => setRestock(v === true)} />
                    <Label htmlFor={`restock-${row.id}`} className="text-sm">
                      Items are back and sellable: add them to stock
                    </Label>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-end gap-2">
              {canDecide && (
                <>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => act("reject")}>
                    Reject
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => act("approve")}>
                    Approve return
                  </Button>
                </>
              )}
              {canRefund && (
                <Button size="sm" disabled={busy || reference.trim().length < 3} onClick={() => act("refund")}>
                  Mark refunded
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
