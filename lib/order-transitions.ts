import type { OrderStatus, SuborderStatus } from "@/lib/types"

// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for order/suborder status transitions.
// The database authority (public.validate_order_transition) mirrors EXACTLY
// the maps below. Any change here MUST be applied to that function too.
// ─────────────────────────────────────────────────────────────────────────────

// Valid next statuses for a suborder
const SUBORDER_TRANSITIONS: Record<SuborderStatus, SuborderStatus[]> = {
  pending: ["accepted", "cancelled"],
  accepted: ["processing", "cancelled"],
  processing: ["ready_for_delivery", "cancelled"],
  ready_for_delivery: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: ["returned"],
  returned: ["refunded"],
  refunded: [],
  cancelled: [],
}

// Valid next statuses for a master order
const MASTER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["partially_shipped", "shipped", "cancelled"],
  partially_shipped: ["shipped", "cancelled"],
  shipped: ["partially_delivered", "delivered", "cancelled"],
  partially_delivered: ["delivered", "cancelled"],
  delivered: ["completed", "returned", "cancelled"],
  completed: [],
  returned: ["refunded"],
  refunded: [],
  cancelled: [],
}

// ── Validation ───────────────────────────────────────────────────────────────

export function canTransitionSuborder(
  current: SuborderStatus,
  next: SuborderStatus,
): boolean {
  return SUBORDER_TRANSITIONS[current]?.includes(next) ?? false
}

export function canTransitionMaster(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  return MASTER_TRANSITIONS[current]?.includes(next) ?? false
}

// ── Labeled next-step lists (for UI rendering) ───────────────────────────────

export function getValidSuborderTransitions(currentStatus: SuborderStatus): {
  status: SuborderStatus
  label: string
}[] {
  return (SUBORDER_TRANSITIONS[currentStatus] || []).map((status) => ({
    status,
    label: formatTransitionLabel(status),
  }))
}

export function getValidMasterTransitions(currentStatus: OrderStatus): {
  status: OrderStatus
  label: string
}[] {
  return (MASTER_TRANSITIONS[currentStatus] || []).map((status) => ({
    status,
    label: formatTransitionLabel(status),
  }))
}

function formatTransitionLabel(status: string): string {
  const labels: Record<string, string> = {
    completed: "Complete",
    partially_shipped: "Partially Shipped",
    partially_delivered: "Partially Delivered",
    ready_for_delivery: "Ready for Delivery",
    out_for_delivery: "Out for Delivery",
    confirmed: "Confirm",
    accepted: "Accept Order",
    processing: "Start Processing",
    returned: "Returned",
    refunded: "Refunded",
  }
  return labels[status] || status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

// Export the full transition maps for consumers that need the complete matrix
// (e.g. admin filters, DB sync checks).
export { MASTER_TRANSITIONS, SUBORDER_TRANSITIONS }
