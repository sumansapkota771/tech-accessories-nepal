"use client"

import Image from "next/image"
import { Truck, Store, ShoppingBag } from "lucide-react"
import type { CartItem, Quote } from "@/lib/types"
import { formatNPR } from "@/lib/currency"
import { PriceBreakdown } from "@/components/cart/price-breakdown"

interface CheckoutSummaryProps {
  items: CartItem[]
  quote: Quote | null
  loading: boolean
  promo: React.ReactNode
}

export function CheckoutSummary({ items, quote, loading, promo }: CheckoutSummaryProps) {
  // Group by vendor
  const vendorGroups = new Map<string | null, { vendorName: string; items: CartItem[] }>()

  for (const item of items) {
    const vendorId = item.products?.vendor_id ?? null
    const vendor = item.products?.vendors
    const vendorName =
      vendor && "store_name" in vendor ? (vendor as { store_name: string }).store_name : "Tech Accessories Nepal"

    const existing = vendorGroups.get(vendorId)
    if (existing) existing.items.push(item)
    else vendorGroups.set(vendorId, { vendorName, items: [item] })
  }

  return (
    <div className="border border-[var(--rule)] rounded-sm bg-[var(--paper-sunk)] p-5 sm:p-8">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <ShoppingBag className="h-5 w-5 text-[var(--ink)]" />
        <h2 className="t-label text-[var(--ink)]">Order Summary</h2>
      </div>

      <div className="space-y-6">
        {/* Per-vendor items */}
        {Array.from(vendorGroups.entries()).map(([vendorId, group], i) => {
          const priced = quote?.groups.find((g) => g.vendor_id === vendorId)
          return (
            <div key={vendorId ?? "platform"}>
              {/* Vendor label */}
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[var(--rule)]">
                <Store className="h-3.5 w-3.5 text-[var(--ink-3)]" />
                <span className="t-meta font-medium text-[var(--ink-2)]">{group.vendorName}</span>
              </div>

              {/* Items */}
              <div className="space-y-4">
                {group.items.map((item) => {
                  const product = item.products
                  if (!product) return null

                  return (
                    <div key={item.id} className="flex gap-4 items-start">
                      <div className="relative w-12 h-14 rounded-sm overflow-hidden bg-[var(--paper)] border border-[var(--rule)] shrink-0">
                        <Image
                          src={product.image_url || "/placeholder.png"}
                          alt={product.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="t-product line-clamp-2 leading-snug text-[var(--ink)] mb-0.5">{product.name}</p>
                        <p className="t-meta text-[var(--ink-3)]">Qty: {item.quantity}</p>
                      </div>
                      <p className="t-price shrink-0 mt-0.5">{formatNPR(product.price * item.quantity)}</p>
                    </div>
                  )
                })}
              </div>

              {/* Per-seller subtotal */}
              {priced && (
                <div className="mt-4 pt-4 border-t border-[var(--rule)] space-y-2">
                  <div className="flex justify-between t-meta text-[var(--ink-3)]">
                    <span>Seller subtotal</span>
                    <span className="font-medium text-[var(--ink-2)]">{formatNPR(priced.subtotal)}</span>
                  </div>
                  <div className="flex justify-between t-meta text-[var(--ink-3)]">
                    <span className="flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5" />
                      Shipping
                    </span>
                    <span className="font-medium text-[var(--ink-2)]">
                      {priced.shipping === 0 ? "Free" : formatNPR(priced.shipping)}
                    </span>
                  </div>
                </div>
              )}

              {/* Divider between vendors */}
              {i < vendorGroups.size - 1 && <div className="mt-6 h-px bg-[var(--rule)]" />}
            </div>
          )
        })}

        <div className="h-px bg-[var(--rule)]" />

        {promo}

        <div className="h-px bg-[var(--rule)]" />

        <PriceBreakdown quote={quote} loading={loading} />
      </div>
    </div>
  )
}
