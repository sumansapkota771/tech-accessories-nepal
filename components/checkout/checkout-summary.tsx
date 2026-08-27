import { Truck, Store, ShoppingBag } from "lucide-react"
import type { CartItem } from "@/lib/types"

interface CheckoutSummaryProps {
  items: CartItem[]
}

export function CheckoutSummary({ items }: CheckoutSummaryProps) {
  const subtotal = items.reduce((sum, item) => {
    return sum + (item.products?.price || 0) * item.quantity
  }, 0)

  // Group by vendor
  const vendorGroups = new Map<string, { vendorName: string; items: CartItem[]; subtotal: number }>()

  for (const item of items) {
    const vendorId = item.products?.vendor_id || "unknown"
    const vendor = item.products?.vendors
    const vendorName =
      vendor && "store_name" in vendor ? (vendor as { store_name: string }).store_name : "Tech Accessories Nepal"

    const existing = vendorGroups.get(vendorId)
    if (existing) {
      existing.items.push(item)
      existing.subtotal += (item.products?.price || 0) * item.quantity
    } else {
      vendorGroups.set(vendorId, {
        vendorName,
        items: [item],
        subtotal: (item.products?.price || 0) * item.quantity,
      })
    }
  }

  // Estimate per-vendor shipping
  let estimatedShipping = 0
  for (const [, group] of vendorGroups) {
    if (group.subtotal < 5000) {
      estimatedShipping += 150
    }
  }

  const tax = Math.round(subtotal * 0.13)
  const total = subtotal + estimatedShipping + tax

  return (
    <div className="border border-[var(--rule)] rounded-sm bg-[var(--paper-sunk)] p-5 sm:p-8">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <ShoppingBag className="h-5 w-5 text-[var(--ink)]" />
        <h2 className="t-label text-[var(--ink)]">Order Summary</h2>
      </div>

      <div className="space-y-6">
        {/* Per-vendor items */}
        {Array.from(vendorGroups.entries()).map(([vendorId, group], i) => (
          <div key={vendorId}>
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
                    <div className="w-12 h-14 rounded-sm overflow-hidden bg-[var(--paper)] border border-[var(--rule)] shrink-0">
                      <img
                        src={product.image_url || "/placeholder.svg?height=56&width=48"}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="t-product line-clamp-2 leading-snug text-[var(--ink)] mb-0.5">{product.name}</p>
                      <p className="t-meta text-[var(--ink-3)]">Qty: {item.quantity}</p>
                    </div>
                    <p className="t-price shrink-0 mt-0.5">
                      Rs.&nbsp;{(product.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* Per-seller subtotal */}
            <div className="mt-4 pt-4 border-t border-[var(--rule)] space-y-2">
              <div className="flex justify-between t-meta text-[var(--ink-3)]">
                <span>Seller subtotal</span>
                <span className="font-medium text-[var(--ink-2)]">Rs. {group.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between t-meta text-[var(--ink-3)]">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5" />
                  Shipping
                </span>
                <span>
                  {group.subtotal >= 5000 ? (
                    <span className="text-[var(--brand-green)] font-semibold uppercase tracking-wider text-[10px]">Free</span>
                  ) : (
                    <span className="font-medium text-[var(--ink-2)]">Rs. 150</span>
                  )}
                </span>
              </div>
            </div>

            {/* Divider between vendors */}
            {i < vendorGroups.size - 1 && (
              <div className="mt-6 h-px bg-[var(--rule)]" />
            )}
          </div>
        ))}

        <div className="h-px bg-[var(--rule)]" />

        {/* Price breakdown */}
        <div className="space-y-3">
          <div className="flex justify-between t-meta text-[var(--ink-2)]">
            <span>Subtotal</span>
            <span className="text-[var(--ink)] font-medium">Rs. {subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between t-meta text-[var(--ink-2)]">
            <span>Shipping</span>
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

        {/* Total */}
        <div className="pt-1">
          <div className="flex justify-between items-baseline">
            <span className="font-semibold text-[var(--ink)]">Total</span>
            <span className="font-display text-2xl font-bold text-[var(--ink)]">Rs. {total.toLocaleString()}</span>
          </div>
          {estimatedShipping > 0 && (
            <p className="t-meta text-[var(--ink-3)] text-[11px] leading-tight mt-[-8px]">
              Final shipping calculated per seller delivery settings
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
