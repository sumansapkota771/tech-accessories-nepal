"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { SlidersHorizontal, X, RotateCcw } from "lucide-react"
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

  useEffect(() => {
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
    <div className="space-y-7">
      {/* Price Range */}
      <div className="space-y-3">
        <Label className="t-label text-[var(--ink)]">Price Range (NPR)</Label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="min-price" className="t-meta text-[var(--ink-3)] block mb-1">Min</Label>
            <Input
              id="min-price"
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          <div>
            <Label htmlFor="max-price" className="t-meta text-[var(--ink-3)] block mb-1">Max</Label>
            <Input
              id="max-price"
              type="number"
              placeholder="50000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Categories */}
      <div className="space-y-3">
        <Label className="t-label text-[var(--ink)]">Category Taxonomy</Label>
        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2.5">
              <Checkbox
                id={`cat-${category.id}`}
                checked={selectedCategories.includes(category.id)}
                onCheckedChange={(checked) => handleCategoryChange(category.id, checked as boolean)}
              />
              <Label htmlFor={`cat-${category.id}`} className="t-body text-sm cursor-pointer select-none">
                {category.name}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Availability & Attributes */}
      <div className="space-y-3">
        <Label className="t-label text-[var(--ink)]">Allocation & Status</Label>
        <div className="space-y-2.5">
          <div className="flex items-center space-x-2.5">
            <Checkbox
              id="in-stock"
              checked={inStockOnly}
              onCheckedChange={(checked) => setInStockOnly(checked as boolean)}
            />
            <Label htmlFor="in-stock" className="t-body text-sm cursor-pointer select-none">
              In Stock Only
            </Label>
          </div>
          <div className="flex items-center space-x-2.5">
            <Checkbox
              id="featured"
              checked={featuredOnly}
              onCheckedChange={(checked) => setFeaturedOnly(checked as boolean)}
            />
            <Label htmlFor="featured" className="t-body text-sm cursor-pointer select-none">
              Curated Picks
            </Label>
          </div>
        </div>
      </div>

      <div className="h-px bg-[var(--rule)]" />

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <Button onClick={updateFilters} variant="signal" className="w-full h-10 text-xs font-semibold">
          Apply Parameters
          {activeFilterCount > 0 && (
            <span className="ml-2 h-5 w-5 rounded-full bg-white text-[var(--signal)] text-[0.6875rem] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <Button onClick={clearFilters} variant="outline" className="w-full h-10 text-xs text-[var(--ink-2)]">
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Reset All Filters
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

      {/* Mobile trigger */}
      <div className="lg:hidden fixed bottom-6 left-4 right-4 z-40 flex gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="signal" className="flex-1 h-12 shadow-lg" size="lg">
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filter Catalogue
              {activeFilterCount > 0 && (
                <span className="ml-2 h-5 w-5 rounded-full bg-white text-[var(--signal)] text-[0.6875rem] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 overflow-y-auto bg-[var(--paper)] p-6">
            <SheetTitle className="sr-only">Product Filters</SheetTitle>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--rule)]">
              <h3 className="font-display text-lg font-bold">Filters</h3>
              <button
                type="button"
                className="text-[var(--ink-2)] hover:text-[var(--ink)]"
                onClick={() => setOpen(false)}
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
            {filterContent}
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
