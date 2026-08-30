"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ProductCard } from "@/components/ui/product-card"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Product } from "@/lib/types"

interface FeaturedSliderProps {
  products: Product[]
  className?: string
}

export function FeaturedSlider({ products, className }: FeaturedSliderProps) {
  const count = products.length
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count])
  const next = useCallback(() => go(index + 1), [index, go])

  useEffect(() => {
    if (paused || count <= 1) return
    timerRef.current = setInterval(next, 4000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [next, paused, count])

  if (count === 0) return null

  const product = products[index]

  return (
    <div
      className={cn(
        "flex flex-col bg-[var(--paper-sunk)] border border-[var(--rule)] p-3.5 sm:p-4",
        className
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[0.6875rem] font-bold text-[var(--ink-3)] uppercase tracking-[0.12em]">
          More featured
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous featured product"
            className="h-7 w-7 flex items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--rule-strong)] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next featured product"
            className="h-7 w-7 flex items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--rule-strong)] transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="flex-1">
        <ProductCard key={product.id} product={product} className="!rounded-none" />
      </div>

      {count > 1 && (
        <div className="flex items-center gap-1.5 mt-3" aria-hidden="true">
          {products.map((p, i) => (
            <span
              key={p.id}
              className={cn(
                "h-1 rounded-full transition-all duration-300 bg-[var(--rule-strong)]",
                i === index ? "w-5 bg-[var(--signal)]" : "bg-[var(--rule-strong)]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}