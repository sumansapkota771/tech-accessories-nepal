"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Minus, Plus, Trash2, Store } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import type { CartItem } from "@/lib/types"
import { formatNPR } from "@/lib/currency"

interface CartItemsProps {
  items: CartItem[]
}

export function CartItems({ items }: CartItemsProps) {
  const [loadingItems, setLoadingItems] = useState<Set<string>>(new Set())
  const { toast } = useToast()
  const router = useRouter()
  const supabase = createClient()

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return

    setLoadingItems((prev) => new Set(prev).add(itemId))

    try {
      const { error } = await supabase.from("cart_items").update({ quantity: newQuantity }).eq("id", itemId)

      if (error) throw error

      router.refresh()
    } catch (error) {
      console.error("Error updating quantity:", error)
      toast({
        title: "Error",
        description: "Failed to update quantity. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoadingItems((prev) => {
        const newSet = new Set(prev)
        newSet.delete(itemId)
        return newSet
      })
    }
  }

  const removeItem = async (itemId: string) => {
    setLoadingItems((prev) => new Set(prev).add(itemId))

    try {
      const { error } = await supabase.from("cart_items").delete().eq("id", itemId)

      if (error) throw error

      toast({
        title: "Item removed",
        description: "Item has been removed from your cart.",
      })

      router.refresh()
    } catch (error) {
      console.error("Error removing item:", error)
      toast({
        title: "Error",
        description: "Failed to remove item. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoadingItems((prev) => {
        const newSet = new Set(prev)
        newSet.delete(itemId)
        return newSet
      })
    }
  }

  // Group items by vendor
  const vendorGroups = new Map<string, { vendorName: string; items: CartItem[] }>()
  const ungroupedItems: CartItem[] = []

  for (const item of items) {
    const vendor = item.products?.vendors
    if (vendor && "store_name" in vendor) {
      const vendorId = item.products?.vendor_id || "unknown"
      const group = vendorGroups.get(vendorId)
      if (group) {
        group.items.push(item)
      } else {
        vendorGroups.set(vendorId, {
          vendorName: (vendor as { store_name: string }).store_name,
          items: [item],
        })
      }
    } else {
      ungroupedItems.push(item)
    }
  }

  const renderItems = (groupItems: CartItem[], showVendorHeader = false, vendorName?: string) => (
    <>
      {showVendorHeader && vendorName && (
        <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-[var(--rule)]">
          <div className="h-7 w-7 rounded-sm bg-[var(--paper)] border border-[var(--rule)] flex items-center justify-center">
            <Store className="h-3.5 w-3.5 text-[var(--ink-2)]" />
          </div>
          <span className="text-[0.8125rem] font-semibold text-[var(--ink)]">{vendorName}</span>
          <span className="text-[0.6875rem] uppercase tracking-wider font-bold px-2 py-0.5 rounded-sm bg-[var(--paper)] text-[var(--ink-3)] border border-[var(--rule)]">
            {groupItems.length} item{groupItems.length !== 1 ? "s" : ""}
          </span>
        </div>
      )}
      {groupItems.map((item, index) => {
        const product = item.products
        if (!product) return null

        const isLoading = loadingItems.has(item.id)
        const itemTotal = product.price * item.quantity

        return (
          <div key={item.id} className="group">
            <div className="flex gap-3 sm:gap-5">
              <Link
                href={`/products/${product.id}`}
                className="w-[4.5rem] sm:w-24 lg:w-28 aspect-[4/5] rounded-sm overflow-hidden bg-[var(--paper)] flex-shrink-0 relative border border-[var(--rule)] hover:border-[var(--rule-strong)] transition-colors"
              >
                <Image
                  src={product.image_url || "/placeholder.svg?height=100&width=80"}
                  alt={product.name}
                  fill
                  sizes="120px"
                  className="object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div>
                  <Link
                    href={`/products/${product.id}`}
                    className="t-product line-clamp-2 hover:text-[var(--signal-ink)] transition-colors block mb-1"
                  >
                    {product.name}
                  </Link>
                  <p className="t-meta text-[var(--ink-3)]">{formatNPR(product.price)} each</p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 sm:h-9 sm:w-9 rounded-sm border-[var(--rule)] hover:border-[var(--ink)] text-[var(--ink)]"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      disabled={isLoading || item.quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-9 text-center text-sm font-medium tabular-nums text-[var(--ink)]">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 sm:h-9 sm:w-9 rounded-sm border-[var(--rule)] hover:border-[var(--ink)] text-[var(--ink)]"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={isLoading || item.quantity >= product.stock_quantity}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {product.stock_quantity === 0 && (
                    <p className="text-[11px] text-[var(--critical)] mt-1.5 font-bold uppercase tracking-wider">Out of stock</p>
                  )}
                  {product.stock_quantity > 0 && product.stock_quantity < 5 && (
                    <p className="text-[11px] text-[var(--signal-ink)] mt-1.5 font-medium">Only {product.stock_quantity} left</p>
                  )}
                </div>
              </div>

              <div className="text-right flex flex-col justify-between shrink-0 py-0.5">
                <p className="t-price">{formatNPR(itemTotal)}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 sm:h-9 sm:w-9 text-[var(--ink-3)] hover:text-[var(--critical)] self-end -mr-2 sm:mr-0"
                  onClick={() => removeItem(item.id)}
                  disabled={isLoading}
                  aria-label={`Remove ${product.name} from cart`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {index < groupItems.length - 1 && <div className="h-px bg-[var(--rule)] my-5" />}
          </div>
        )
      })}
    </>
  )

  return (
    <div className="border border-[var(--rule)] rounded-sm bg-[var(--paper-sunk)] p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--rule)]">
        <h2 className="text-[0.9375rem] font-bold text-[var(--ink)] tracking-[-0.01em]">Your Items</h2>
        <span className="text-[0.75rem] text-[var(--ink-3)] font-medium">
          {items.length} item{items.length !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="space-y-6">
        {/* Grouped vendor items */}
        {Array.from(vendorGroups.entries()).map(([vendorId, group], groupIndex) => (
          <div key={vendorId}>
            {renderItems(group.items, true, group.vendorName)}
            {groupIndex < vendorGroups.size - 1 && <div className="h-px bg-[var(--rule)] my-6" />}
          </div>
        ))}

        {/* Unassigned items */}
        {ungroupedItems.length > 0 && (
          <div>
            {renderItems(ungroupedItems)}
          </div>
        )}
      </div>
    </div>
  )
}
