"use client"

import { useState, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RotateCcw } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Category } from "@/lib/types"

export function ProductsFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [categories, setCategories] = useState<Category[]>([])
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "")
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "")
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get("category")?.split(",").filter(Boolean) || [],
  )
  const [inStockOnly, setInStockOnly] = useState(searchParams.get("in_stock") === "true")
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get("featured") === "true")
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    const supabase = createClient()
    const { data, error } = await supabase.from("categories").select("*").order("name")
    if (!error && data) {
      setCategories(data)
    }
  }

  const updateFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())

    if (minPrice) params.set("min_price", minPrice)
    else params.delete("min_price")

    if (maxPrice) params.set("max_price", maxPrice)
    else params.delete("max_price")

    if (selectedCategories.length > 0) {
      params.set("category", selectedCategories.join(","))
    } else {
      params.delete("category")
    }

    if (inStockOnly) params.set("in_stock", "true")
    else params.delete("in_stock")

    if (featuredOnly) params.set("featured", "true")
    else params.delete("featured")

    params.delete("page")
    router.push(`/products?${params.toString()}`)
    setOpen(false)
  }, [minPrice, maxPrice, selectedCategories, inStockOnly, featuredOnly, searchParams, router])

  const clearFilters = () => {
    setMinPrice("")
    setMaxPrice("")
    setSelectedCategories([])
    setInStockOnly(false)
    setFeaturedOnly(false)
    router.push("/products")
    setOpen(false)
  }

  const activeFilterCount =
    (selectedCategories.length > 0 ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (featuredOnly ? 1 : 0)

  const handleCategoryChange = (categoryId: string, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, categoryId])
    } else {
      setSelectedCategories(selectedCategories.filter((id) => id !== categoryId))
    }
  }

  const filterContent = (
    <div className="space-y-6">
      {/* Price Range */}
      <div className="space-y-3">
        <Label className="text-[0.8125rem] font-bold text-[var(--ink)] tracking-[-0.008em]">Price Range</Label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="min-price" className="text-[0.6875rem] text-[var(--ink-3)] block mb-1.5 font-medium uppercase tracking-wider">Min</Label>
            <Input
              id="min-price"
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="h-10 text-sm border-[var(--rule)] focus-visible:border-[var(--signal)] transition-colors"
            />
          </div>
          <div>
            <Label htmlFor="max-price" className="text-[0.6875rem] text-[var(--ink-3)] block mb-1.5 font-medium uppercase tracking-wider">Max</Label>
            <Input
              id="max-price"
              type="number"
              placeholder="50000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-10 text-sm border-[var(--rule)] focus-visible:border-[var(--signal)] transition-colors"
            />
          </div>
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Categories */}
      <div className="space-y-3">
        <Label className="text-[0.8125rem] font-bold text-[var(--ink)] tracking-[-0.008em]">Categories</Label>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-2 scrollbar-thin">
          {categories.map((category) => (
            <label
              key={category.id}
              htmlFor={`cat-${category.id}`}
              className="flex items-center gap-2.5 py-1.5 px-2 rounded-sm hover:bg-[var(--paper)] cursor-pointer transition-colors group"
            >
              <Checkbox
                id={`cat-${category.id}`}
                checked={selectedCategories.includes(category.id)}
                onCheckedChange={(checked) => handleCategoryChange(category.id, checked as boolean)}
                className="data-[state=checked]:bg-[var(--signal)] data-[state=checked]:border-[var(--signal)]"
              />
              <span className="text-[0.8125rem] text-[var(--ink-2)] group-hover:text-[var(--ink)] transition-colors flex-1">
                {category.name}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Availability & Attributes */}
      <div className="space-y-3">
        <Label className="text-[0.8125rem] font-bold text-[var(--ink)] tracking-[-0.008em]">Filters</Label>
        <div className="space-y-2">
          <label
            htmlFor="in-stock"
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-sm hover:bg-[var(--paper)] cursor-pointer transition-colors group"
          >
            <Checkbox
              id="in-stock"
              checked={inStockOnly}
              onCheckedChange={(checked) => setInStockOnly(checked as boolean)}
              className="data-[state=checked]:bg-[var(--signal)] data-[state=checked]:border-[var(--signal)]"
            />
            <span className="text-[0.8125rem] text-[var(--ink-2)] group-hover:text-[var(--ink)] transition-colors">
              In Stock Only
            </span>
          </label>
          <label
            htmlFor="featured"
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-sm hover:bg-[var(--paper)] cursor-pointer transition-colors group"
          >
            <Checkbox
              id="featured"
              checked={featuredOnly}
              onCheckedChange={(checked) => setFeaturedOnly(checked as boolean)}
              className="data-[state=checked]:bg-[var(--signal)] data-[state=checked]:border-[var(--signal)]"
            />
            <span className="text-[0.8125rem] text-[var(--ink-2)] group-hover:text-[var(--ink)] transition-colors">
              Featured Items
            </span>
          </label>
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Actions */}
      <div className="space-y-3 pt-2">
        <Button onClick={updateFilters} variant="signal" className="w-full h-11 text-sm font-semibold shadow-sm hover:shadow-md transition-all">
          Apply Filters
          {activeFilterCount > 0 && (
            <span className="ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-white text-[var(--signal)] text-[0.6875rem] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <Button onClick={clearFilters} variant="outline" className="w-full h-11 text-sm text-[var(--ink-2)] border-[var(--rule)] hover:border-[var(--ink)] hover:bg-[var(--paper)]">
            <RotateCcw className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--rule)]">
            <h3 className="t-label text-[var(--ink)]">Refine Catalogue</h3>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="t-meta text-[var(--signal-ink)] hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          {filterContent}
        </div>
      </div>

      {/* Fixed filter button at the bottom (mobile / tablet only), portaled to body */}
      {mounted &&
        createPortal(
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="fixed bottom-[4.5rem] right-4 md:bottom-5 z-[60] inline-flex items-center justify-center h-11 w-11 rounded-full bg-[var(--signal)] text-white shadow-lg hover:shadow-xl transition-all"
              aria-label="Filter products"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="9" cy="18" r="2" />
              </svg>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--critical)] text-white text-[0.625rem] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {open && (
              <div className="fixed inset-0 z-[70]">
                <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-hidden="true" />
                <div role="dialog" aria-modal="true" aria-label="Filter products" className="absolute bottom-0 left-0 right-0 bg-[var(--paper)] border-t border-[var(--rule)] rounded-t-lg shadow-2xl max-h-[82vh] overflow-y-auto p-5 pb-8">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--rule)]">
                    <h3 className="t-label text-[var(--ink)]">Refine Catalogue</h3>
                    <div className="flex items-center gap-3">
                      {activeFilterCount > 0 && (
                        <button type="button" onClick={clearFilters} className="t-meta text-[var(--signal-ink)] hover:underline">
                          Clear all
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-[var(--rule)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors"
                        aria-label="Close filters"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  {filterContent}
                </div>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
