"use client"

import { useCallback, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { createPromoCode, setPromoActive } from "@/lib/actions/promos"
import { createClient } from "@/lib/supabase/client"
import { formatNPR } from "@/lib/currency"
import type { PromoCode } from "@/lib/types"

type Row = PromoCode & { vendors: { store_name: string } | null }

const EMPTY = {
  code: "",
  discount_type: "percentage" as "percentage" | "fixed",
  discount_value: "",
  min_order_amount: "",
  max_uses: "",
  vendor_id: "",
  expires_on: "",
}

const select = "w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
const optionalNumber = (value: string) => (value.trim() ? Number(value) : null)

export function AdminPromos() {
  const [promos, setPromos] = useState<Row[] | null>(null)
  const [stores, setStores] = useState<{ id: string; store_name: string }[]>([])
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const load = useCallback(async () => {
    const supabase = createClient()
    const [codes, vendors] = await Promise.all([
      supabase.from("promo_codes").select("*, vendors(store_name)").order("created_at", { ascending: false }),
      supabase.from("vendors").select("id, store_name").eq("status", "approved").order("store_name"),
    ])
    if (codes.error) console.error("Failed to load promo codes:", codes.error)
    setPromos((codes.data as unknown as Row[]) ?? [])
    setStores(vendors.data ?? [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: e.target.value }))

  const create = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const result = await createPromoCode({
      code: form.code,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      min_order_amount: optionalNumber(form.min_order_amount),
      max_uses: optionalNumber(form.max_uses),
      vendor_id: form.vendor_id || null,
      // Valid through the end of the chosen day, Nepal time.
      expires_at: form.expires_on ? new Date(`${form.expires_on}T23:59:59+05:45`).toISOString() : null,
    })
    setSaving(false)
    if (!result.success) {
      toast({ title: "Not created", description: result.error, variant: "destructive" })
      return
    }
    setForm(EMPTY)
    await load()
  }

  const toggle = async (promo: Row) => {
    const result = await setPromoActive(promo.id, !promo.is_active)
    if (!result.success) toast({ title: "Error", description: result.error, variant: "destructive" })
    await load()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>New promo code</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="promo-new-code">Code</Label>
              <Input id="promo-new-code" required maxLength={30} value={form.code} onChange={set("code")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-type">Type</Label>
              <select id="promo-type" className={select} value={form.discount_type} onChange={set("discount_type")}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount (Rs.)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-value">{form.discount_type === "percentage" ? "Percent off (max 50)" : "Rupees off"}</Label>
              <Input id="promo-value" type="number" required min={1} step="any" value={form.discount_value} onChange={set("discount_value")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-min">Minimum order (optional)</Label>
              <Input id="promo-min" type="number" min={0} value={form.min_order_amount} onChange={set("min_order_amount")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-uses">Total uses (optional)</Label>
              <Input id="promo-uses" type="number" min={1} step={1} value={form.max_uses} onChange={set("max_uses")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-expiry">Last valid day (optional)</Label>
              <Input id="promo-expiry" type="date" value={form.expires_on} onChange={set("expires_on")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="promo-vendor">Who pays for the discount</Label>
              <select id="promo-vendor" className={select} value={form.vendor_id} onChange={set("vendor_id")}>
                <option value="">The platform (works on any cart)</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.store_name} (that store&apos;s items only)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Creating…" : "Create code"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {!promos ? (
        <div className="h-32 bg-muted animate-pulse rounded-lg" />
      ) : promos.length === 0 ? (
        <p className="text-center py-8 text-muted-foreground">No promo codes yet.</p>
      ) : (
        <div className="space-y-2">
          {promos.map((promo) => (
            <Card key={promo.id}>
              <CardContent className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-mono font-semibold">{promo.code}</p>
                  <p className="text-sm text-muted-foreground">
                    {[
                      promo.discount_type === "percentage"
                        ? `${Number(promo.discount_value)}% off`
                        : `${formatNPR(Number(promo.discount_value))} off`,
                      promo.vendors?.store_name ?? "Platform",
                      `used ${promo.used_count}${promo.max_uses ? ` of ${promo.max_uses}` : ""}`,
                      promo.min_order_amount && `min ${formatNPR(Number(promo.min_order_amount))}`,
                      promo.expires_at && `until ${new Date(promo.expires_at).toLocaleDateString()}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={promo.is_active ? "default" : "secondary"}>{promo.is_active ? "Active" : "Off"}</Badge>
                  <Button variant="outline" size="sm" onClick={() => toggle(promo)}>
                    {promo.is_active ? "Turn off" : "Turn on"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
