// Centralized NPR currency formatting. Use these everywhere rather than
// hand-formatting "Rs." / "रू" strings throughout the application.

export const NPR_SYMBOL = "Rs."
export const NPR_SYMBOL_NP = "रू"
export const NPR_CODE = "NPR"

const nprFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
})

/**
 * Format a number as an NPR amount with the "Rs." prefix and lakh/crore
 * grouping, e.g. Rs. 1,50,000.
 */
export function formatNPR(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0
  return `${NPR_SYMBOL} ${nprFormatter.format(Math.round(value))}`
}

/**
 * Format with the Devanagari rupee sign (रू).
 */
export function formatNPRNp(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0
  return `${NPR_SYMBOL_NP} ${nprFormatter.format(Math.round(value))}`
}

/**
 * Compact form for spaces with limited width, e.g. grid cards.
 */
export function formatNPRCompact(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0
  if (Math.abs(value) >= 100000) {
    return `${NPR_SYMBOL} ${(value / 100000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}L`
  }
  return formatNPR(value)
}

/**
 * Format a percentage discount given original and sale price (0-100).
 */
export function discountPercent(originalPrice: number | null | undefined, price: number): number | null {
  if (!originalPrice || originalPrice <= 0 || price >= originalPrice) return null
  return Math.round(((originalPrice - price) / originalPrice) * 100)
}
