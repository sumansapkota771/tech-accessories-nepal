"use client"

import Link from "next/link"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Eye, RotateCcw, X, Download } from "lucide-react"
import { cancelOrder } from "@/lib/actions/orders"
import { getStatusColor, formatStatus } from "@/lib/order-utils"
import type { Order, OrderItem } from "@/lib/types"
import { formatNPR } from "@/lib/currency"
import { useToast } from "@/hooks/use-toast"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@/lib/supabase/client"

interface OrdersListProps {
  orders: (Order & {
    order_items: (OrderItem & {
      products: {
        id: string
        name: string
        image_url: string | null
      } | null
    })[]
    suborders?: {
      id: string
      vendor_id: string
      status: string
      subtotal: number
      vendors: { store_name: string; slug: string } | null
    }[]
  })[]
}

export function OrdersList({ orders }: OrdersListProps) {
  const [isLoading, setIsLoading] = useState<string | null>(null)
  const supabase = createBrowserClient()
  const { toast } = useToast()
  const router = useRouter()

  const handleReorder = async (order: Order & {
    order_items: (OrderItem & {
      products: { id: string; name: string; image_url: string | null } | null
    })[]
  }) => {
    setIsLoading(order.id)
    try {
      const cartItems = order.order_items.map((item) => ({
        user_id: order.user_id,
        product_id: item.product_id,
        quantity: item.quantity,
      }))

      const { error } = await supabase
        .from("cart_items")
        .upsert(cartItems, { onConflict: "user_id,product_id" })

      if (error) throw error

      toast({ title: "Items added to cart", description: "All items from this order have been added to your cart." })
      router.push("/cart")
    } catch (error) {
      console.error("Error reordering:", error)
      toast({ title: "Error", description: "Failed to add items to cart.", variant: "destructive" })
    } finally {
      setIsLoading(null)
    }
  }

  const handleCancelOrder = async (orderId: string) => {
    setIsLoading(orderId)
    try {
      const result = await cancelOrder(orderId)
      if (!result.success) throw new Error(result.error)

      toast({ title: "Order cancelled", description: "Your order has been cancelled successfully." })
      router.refresh()
    } catch (error) {
      console.error("Error cancelling order:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to cancel order.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      {orders.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)]">
          <p className="font-display text-xl font-bold text-[var(--ink)] mb-2">No orders placed yet</p>
          <p className="t-body text-sm text-[var(--ink-2)] max-w-sm mx-auto mb-6">
            When you place an order, its real-time shipping tracking and receipt will appear here.
          </p>
          <Button variant="signal" size="sm" asChild>
            <Link href="/products">Explore Catalogue</Link>
          </Button>
        </div>
      ) : (
        orders.map((order) => (
          <div
            key={order.id}
            className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] overflow-hidden transition-all hover:border-[var(--rule-strong)]"
          >
            {/* Order Card Header */}
            <div className="p-5 bg-[var(--paper-raised)] border-b border-[var(--rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-base font-bold text-[var(--ink)]">
                    Order #{order.id.slice(-8).toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded-sm text-xs font-semibold uppercase tracking-wider ${getStatusColor(order.status)}`}>
                    {formatStatus(order.status)}
                  </span>
                </div>
                <p className="t-meta text-[var(--ink-3)] mt-1">
                  Placed on {new Date(order.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                </p>
              </div>

              <div className="sm:text-right">
                <p className="font-display text-lg font-bold text-[var(--ink)]">
                  {formatNPR(order.total_amount)}
                </p>
                <p className="t-meta text-[var(--ink-3)]">
                  {order.order_items.length} item{order.order_items.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>

            {/* Order Card Content */}
            <div className="p-5 space-y-4">
              {/* Per-vendor fulfillment status */}
              {order.suborders && order.suborders.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {order.suborders.map((suborder) => (
                    <span
                      key={suborder.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs border border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-2)]"
                    >
                      <span className="font-semibold text-[var(--ink)]">
                        {suborder.vendors?.store_name || "Seller"}:
                      </span>{" "}
                      {formatStatus(suborder.status)}
                    </span>
                  ))}
                </div>
              )}

              {/* Order Items Preview */}
              <div className="flex gap-3 overflow-x-auto pb-2 rail">
                {order.order_items.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="relative flex-shrink-0 w-16 h-16 rounded-sm overflow-hidden bg-[var(--paper)] border border-[var(--rule)]"
                  >
                    <Image
                      src={item.products?.image_url || "/placeholder.png"}
                      alt={item.products?.name || "Product"}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                ))}
                {order.order_items.length > 4 && (
                  <div className="flex-shrink-0 w-16 h-16 rounded-sm bg-[var(--paper-raised)] border border-[var(--rule)] flex items-center justify-center t-meta font-bold text-[var(--ink-2)]">
                    +{order.order_items.length - 4}
                  </div>
                )}
              </div>

              {/* Actions Strip */}
              <div className="flex gap-2 flex-wrap pt-2 border-t border-[var(--rule)]">
                <Button variant="outline" size="sm" className="h-8 text-xs font-semibold" asChild>
                  <Link href={`/orders/${order.id}`}>
                    <Eye className="h-3.5 w-3.5 mr-1.5" />
                    View Details & Tracking
                  </Link>
                </Button>

                <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                  <a href={`/orders/${order.id}/receipt`} target="_blank" rel="noopener noreferrer">
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Receipt
                  </a>
                </Button>

                {(order.status === "pending" || order.status === "confirmed") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancelOrder(order.id)}
                    disabled={isLoading === order.id}
                    className="h-8 text-xs text-[var(--critical)] hover:bg-[var(--critical)]/10 border-[var(--critical)]/30"
                  >
                    <X className="h-3.5 w-3.5 mr-1.5" />
                    {isLoading === order.id ? "Cancelling..." : "Cancel Order"}
                  </Button>
                )}

                {(order.status === "delivered" || order.status === "completed") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleReorder(order)}
                    disabled={isLoading === order.id}
                    className="h-8 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    {isLoading === order.id ? "Adding..." : "Reorder Items"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

