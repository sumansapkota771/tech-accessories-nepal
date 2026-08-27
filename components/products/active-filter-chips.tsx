"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { X, RotateCcw } from "lucide-react"

interface ActiveFilterChipsProps {
  categoryNames?: Record<string, string>
}

export function ActiveFilterChips({ categoryNames = {} }: ActiveFilterChipsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const search = searchParams.get("search")
  const categoryParam = searchParams.get("category")
  const minPrice = searchParams.get("min_price")
  const maxPrice = searchParams.get("max_price")
  const inStock = searchParams.get("in_stock") === "true"
  const featured = searchParams.get("featured") === "true"

  const categories = categoryParam ? categoryParam.split(",").filter(Boolean) : []

  const hasFilters = Boolean(
    search || categories.length > 0 || minPrice || maxPrice || inStock || featured
  )

  if (!hasFilters) return null

  const removeParam = (key: string, valueToRemove?: string) => {
    const params = new URLSearchParams(searchParams.toString())

    if (key === "category" && valueToRemove) {
      const updatedCategories = categories.filter((id) => id !== valueToRemove)
      if (updatedCategories.length > 0) {
        params.set("category", updatedCategories.join(","))
      } else {
        params.delete("category")
      }
    } else {
      params.delete(key)
    }

    params.delete("page")
    router.push(`/products?${params.toString()}`)
  }

  const clearAll = () => {
    router.push("/products")
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1 pb-4">
      <span className="t-meta text-[var(--ink-3)] mr-1">Active Filters:</span>

      {search && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-[var(--paper-sunk)] border border-[var(--rule)] text-[var(--ink)]">
          Search: &ldquo;{search}&rdquo;
          <button
            type="button"
            onClick={() => removeParam("search")}
            className="text-[var(--ink-3)] hover:text-[var(--critical)] ml-0.5"
            aria-label="Remove search filter"
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      )}

      {categories.map((catId) => (
        <span
          key={catId}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-[var(--paper-sunk)] border border-[var(--rule)] text-[var(--ink)]"
        >
          {categoryNames[catId] || "Category"}
          <button
            type="button"
            onClick={() => removeParam("category", catId)}
            className="text-[var(--ink-3)] hover:text-[var(--critical)] ml-0.5"
            aria-label={`Remove category filter`}
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      ))}

      {(minPrice || maxPrice) && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-[var(--paper-sunk)] border border-[var(--rule)] text-[var(--ink)]">
          Price: Rs. {minPrice || "0"} – Rs. {maxPrice || "Max"}
          <button
            type="button"
            onClick={() => {
              removeParam("min_price")
              removeParam("max_price")
            }}
            className="text-[var(--ink-3)] hover:text-[var(--critical)] ml-0.5"
            aria-label="Remove price filter"
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      )}

      {inStock && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-[var(--paper-sunk)] border border-[var(--rule)] text-[var(--ink)]">
          In Stock Only
          <button
            type="button"
            onClick={() => removeParam("in_stock")}
            className="text-[var(--ink-3)] hover:text-[var(--critical)] ml-0.5"
            aria-label="Remove in stock filter"
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      )}

      {featured && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-[var(--paper-sunk)] border border-[var(--rule)] text-[var(--ink)]">
          Curated Picks
          <button
            type="button"
            onClick={() => removeParam("featured")}
            className="text-[var(--ink-3)] hover:text-[var(--critical)] ml-0.5"
            aria-label="Remove featured filter"
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      )}

      <button
        type="button"
        onClick={clearAll}
        className="inline-flex items-center gap-1 text-xs text-[var(--signal-ink)] hover:underline ml-2"
      >
        <RotateCcw className="h-3 w-3" />
        Reset all
      </button>
    </div>
  )
}
