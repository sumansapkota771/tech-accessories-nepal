/**
 * A one-line client-side bus so any surface that mutates the cart or wishlist
 * can tell the header to re-read its counts, and the cart drawer to refresh
 * without a full navigation. Server state stays the single source of truth —
 * these events only say "go look again".
 */

export const CART_CHANGED = "tan:cart-changed"
export const WISHLIST_CHANGED = "tan:wishlist-changed"
export const CART_OPEN = "tan:cart-open"

export function notifyCartChanged() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(CART_CHANGED))
}

export function notifyWishlistChanged() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(WISHLIST_CHANGED))
}

/** Opens the cart panel — used right after a successful add to cart. */
export function openCartPanel() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(CART_OPEN))
}

export function onEvent(name: string, handler: () => void) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(name, handler)
  return () => window.removeEventListener(name, handler)
}
