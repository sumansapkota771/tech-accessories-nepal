"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import type { Address } from "@/lib/types"

const FIELDS = [
  { name: "label", label: "Name this address", required: true, max: 40, placeholder: "Home" },
  { name: "full_name", label: "Full name", required: true, max: 100 },
  { name: "phone", label: "Phone", required: true, max: 20 },
  { name: "address", label: "Street address", required: true, max: 300 },
  { name: "city", label: "City", required: true, max: 100 },
  { name: "postal_code", label: "Postal code", required: false, max: 20 },
] as const

type Draft = Record<(typeof FIELDS)[number]["name"], string> & { id?: string }

const EMPTY: Draft = { label: "Home", full_name: "", phone: "", address: "", city: "", postal_code: "" }

export function AddressBook({ userId }: { userId: string }) {
  const [addresses, setAddresses] = useState<Address[] | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("addresses")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at")
    if (error) console.error("Failed to load addresses:", error)
    setAddresses((data as Address[]) ?? [])
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  const failed = (description: string) => toast({ title: "Not saved", description, variant: "destructive" })

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft) return
    setSaving(true)
    const { id, ...values } = draft
    const row = { ...values, postal_code: values.postal_code || null }
    const supabase = createClient()
    const { error } = id
      ? await supabase.from("addresses").update(row).eq("id", id)
      : await supabase.from("addresses").insert({ ...row, user_id: userId, is_default: !addresses?.length })
    setSaving(false)
    if (error) return failed("Check each field. You can save up to 10 addresses.")
    setDraft(null)
    await load()
  }

  const makeDefault = async (id: string) => {
    const { error } = await createClient().from("addresses").update({ is_default: true }).eq("id", id)
    if (error) return failed("Could not change the default.")
    await load()
  }

  const remove = async (id: string) => {
    if (!confirm("Delete this address?")) return
    const { error } = await createClient().from("addresses").delete().eq("id", id)
    if (error) return failed("Could not delete the address.")
    await load()
  }

  if (!addresses) return <div className="h-32 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />

  return (
    <div className="space-y-4">
      {addresses.map((saved) => (
        <div key={saved.id} className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-5">
          <p className="font-semibold">
            {saved.label}
            {saved.is_default && <span className="t-meta ml-2 text-[var(--brand-green)]">Default</span>}
          </p>
          <p className="t-meta text-[var(--ink-2)] mt-1">
            {[saved.full_name, saved.phone, saved.address, saved.city, saved.postal_code].filter(Boolean).join(", ")}
          </p>
          <div className="flex gap-2 mt-3 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDraft({ ...saved, postal_code: saved.postal_code ?? "" })}
            >
              Edit
            </Button>
            {!saved.is_default && (
              <Button variant="outline" size="sm" onClick={() => makeDefault(saved.id)}>
                Make default
              </Button>
            )}
            <Button variant="ghost" size="sm" className="text-[var(--critical)]" onClick={() => remove(saved.id)}>
              Delete
            </Button>
          </div>
        </div>
      ))}

      {draft ? (
        <form onSubmit={save} className="rounded-sm border border-[var(--rule)] p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {FIELDS.map((field) => (
              <div key={field.name} className="space-y-1.5">
                <Label htmlFor={`address-${field.name}`}>{field.label}</Label>
                <Input
                  id={`address-${field.name}`}
                  required={field.required}
                  maxLength={field.max}
                  value={draft[field.name]}
                  onChange={(e) => setDraft({ ...draft, [field.name]: e.target.value })}
                  className="h-11"
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="signal" disabled={saving}>
              {saving ? "Saving…" : "Save address"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setDraft(EMPTY)} disabled={addresses.length >= 10}>
          Add address
        </Button>
      )}
    </div>
  )
}
