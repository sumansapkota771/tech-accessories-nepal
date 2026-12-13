"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import {
  Cpu,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  Zap,
  Monitor,
  Keyboard,
  Mouse,
  Check,
  ShoppingCart,
  RotateCcw,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { addItemsToCart } from "@/lib/cart"
import { useToast } from "@/hooks/use-toast"
import { notifyCartChanged } from "@/lib/cart-events"
import { cn } from "@/lib/utils"
import { formatNPR } from "@/lib/currency"

export interface PcBuilderProduct {
  id: string
  name: string
  price: number
  image_url: string | null
  brand: string | null
}

export interface PcBuilderSlot {
  key: string
  label: string
  optional?: boolean
  categoryName: string
  products: PcBuilderProduct[]
}

interface PcBuilderProps {
  slots: PcBuilderSlot[]
}

const SLOT_ICONS: Record<string, typeof Cpu> = {
  cpu: Cpu,
  gpu: CircuitBoard,
  ram: MemoryStick,
  storage: HardDrive,
  psu: Zap,
  monitor: Monitor,
  keyboard: Keyboard,
  mouse: Mouse,
}

const inr = (n: number) => formatNPR(n)

export function PcBuilder({ slots }: PcBuilderProps) {
  const defaults = useMemo(() => {
    const seed: Record<string, string | null> = {}
    for (const slot of slots) {
      seed[slot.key] = slot.products[0]?.id ?? null
    }
    return seed
  }, [slots])

  const [selected, setSelected] = useState<Record<string, string | null>>(defaults)
  const [added, setAdded] = useState(false)
  const { toast } = useToast()

  const lines = useMemo(() => {
    const out: PcBuilderProduct[] = []
    for (const slot of slots) {
      const id = selected[slot.key]
      if (!id) continue
      const product = slot.products.find((p) => p.id === id)
      if (product) out.push(product)
    }
    return out
  }, [slots, selected])

  const total = lines.reduce((sum, p) => sum + p.price, 0)
  const filledCore = slots.filter((s) => !s.optional).length
  const selectedCore = slots.filter((s) => !s.optional && selected[s.key]).length
  const complete = selectedCore === filledCore

  const toggle = (slotKey: string, id: string) => {
    setSelected((prev) => ({ ...prev, [slotKey]: prev[slotKey] === id ? (slots.find((s) => s.key === slotKey)?.optional ? null : id) : id }))
  }

  const reset = () => setSelected(defaults)

  const addBuild = async () => {
    if (lines.length === 0) return
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to add your build to the cart.",
          variant: "destructive",
        })
        return
      }

      const { error } = await addItemsToCart(
        supabase,
        user.id,
        lines.map((line) => ({ productId: line.id })),
        "ensure",
      )
      if (error) throw new Error(error)

      notifyCartChanged()
      setAdded(true)
      toast({
        title: "Build added to cart",
        description: `${lines.length} component${lines.length === 1 ? "" : "s"} for your PC build are in your cart.`,
      })
      setTimeout(() => setAdded(false), 1500)
    } catch {
      toast({
        title: "Error",
        description: "Failed to add your build to the cart. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Slot list */}
      <div className="lg:col-span-8 space-y-5">
        {slots.map((slot) => {
          const Icon = SLOT_ICONS[slot.key] ?? Cpu
          const current = selected[slot.key]
          return (
            <section
              key={slot.key}
              className="border border-[var(--rule)] bg-[var(--paper-sunk)] rounded-sm p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[var(--signal-wash)] border border-[var(--signal)]/20 text-[var(--signal-ink)]">
                    <Icon className="h-5 w-5" strokeWidth={1.6} />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
                      {slot.label}
                    </h2>
                    <p className="t-meta text-[var(--ink-3)]">{slot.categoryName}</p>
                  </div>
                </div>
                {slot.optional && (
                  <span
                    className={cn(
                      "t-meta px-2 py-0.5 rounded-full border font-semibold",
                      current
                        ? "text-[var(--signal-ink)] border-[var(--signal)]/30 bg-[var(--signal-wash)]"
                        : "text-[var(--ink-3)] border-[var(--rule-strong)]",
                    )}
                  >
                    {current ? "Included" : "Optional"}
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {slot.products.map((product) => {
                  const active = current === product.id
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => toggle(slot.key, product.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-sm border p-3 text-left transition-colors",
                        active
                          ? "border-[var(--signal)] bg-[var(--paper)] ring-1 ring-[var(--signal)]/30"
                          : "border-[var(--rule)] bg-[var(--paper)] hover:border-[var(--rule-strong)]",
                      )}
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-sm bg-[var(--paper-sunk)] border border-[var(--rule)]">
                        {product.image_url ? (
                          <Image src={product.image_url} alt={product.name} fill sizes="48px" className="object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.8125rem] font-semibold text-[var(--ink)] leading-snug line-clamp-2">
                          {product.name}
                        </p>
                        <p className="t-meta text-[var(--ink-3)] mt-0.5">
                          {product.brand} · {inr(product.price)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          active
                            ? "bg-[var(--signal)] border-[var(--signal)] text-white"
                            : "border-[var(--rule-strong)] text-transparent",
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      {/* Summary sidebar */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--rule)]">
            <h2 className="t-label text-[var(--ink)]">Your build</h2>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 t-meta text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <ul className="py-4 space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
            {slots.map((slot) => {
              const id = selected[slot.key]
              const product = id ? slot.products.find((p) => p.id === id) : undefined
              return (
                <li key={slot.key} className="flex items-center justify-between gap-3">
                  <span className="t-meta text-[var(--ink-3)] shrink-0">{slot.label}</span>
                  {product ? (
                    <span className="text-[0.75rem] text-[var(--ink)] text-right line-clamp-1">
                      {product.name}
                      <span className="block text-[var(--ink-3)] tabular-nums">{inr(product.price)}</span>
                    </span>
                  ) : (
                    <span className="t-meta text-[var(--ink-3)] text-right">Skipped</span>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="pt-4 border-t border-[var(--rule)] space-y-4">
            <div className="flex items-center justify-between">
              <span className="t-label text-[var(--ink)]">Estimated total</span>
              <span className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] tabular-nums">
                {inr(total)}
              </span>
            </div>

            <button
              type="button"
              onClick={addBuild}
              disabled={!complete || added}
              className={cn(
                "inline-flex w-full items-center justify-center gap-2 px-5 py-3 font-semibold transition-colors",
                added
                  ? "bg-[var(--brand-green)]/15 text-[var(--brand-green)] border border-[var(--brand-green)]/30"
                  : "bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--signal)] hover:text-white",
                !complete && !added && "opacity-40 pointer-events-none",
              )}
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
              {added ? "Build added" : complete ? `Add build to cart (${lines.length})` : "Pick every part"}
            </button>

            {!complete && (
              <p className="t-meta text-[var(--ink-3)] text-center">
                Select all {filledCore} required components to continue.
              </p>
            )}
            <p className="t-meta text-[var(--ink-3)] text-center">
              Parts priced individually. Sign in to save this build to your cart.
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}