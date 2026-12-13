"use client"

import Link from "next/link"
import Image from "next/image"
import { Zap, Headphones, Shield, Laptop, BatteryCharging, Gamepad2, ArrowRight } from "lucide-react"

interface QuickCategory {
  id: string
  name: string
  slug?: string
  image_url?: string
  icon?: any
}

const PURPLE = "bg-[var(--signal-wash)] text-[var(--signal-ink)]"
const BLUE = "bg-[var(--brand-blue-wash)] text-[var(--brand-blue-ink)]"

// Alternates the two logo colours, so the strip reads as one brand.
const DEFAULT_QUICK_CATEGORIES = [
  { id: "chargers", name: "Fast Chargers", icon: Zap, color: BLUE },
  { id: "audio", name: "Audio Gear", icon: Headphones, color: PURPLE },
  { id: "cases", name: "Cases & Glass", icon: Shield, color: BLUE },
  { id: "powerbanks", name: "Power Banks", icon: BatteryCharging, color: PURPLE },
  { id: "laptop", name: "Laptop Hubs", icon: Laptop, color: BLUE },
  { id: "gaming", name: "Gaming Gear", icon: Gamepad2, color: PURPLE },
]

export function MobileAppQuickNav({ categories = [] }: { categories?: any[] }) {
  const displayCategories = categories.length > 0 ? categories.slice(0, 8) : DEFAULT_QUICK_CATEGORIES

  return (
    <div className="md:hidden py-4 border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-sm font-bold text-[var(--ink)]">
            Explore categories
          </h3>
          <Link
            href="/categories"
            className="text-[11px] font-semibold text-[var(--brand-blue-ink)] inline-flex items-center gap-1"
          >
            All <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Horizontal Smooth App Scroll Strip */}
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory">
          {displayCategories.map((cat, i) => {
            const fallback = DEFAULT_QUICK_CATEGORIES[i % DEFAULT_QUICK_CATEGORIES.length]
            const Icon = fallback.icon

            return (
              <Link
                key={cat.id || i}
                href={`/products?category=${cat.id || ""}`}
                className="flex-shrink-0 snap-start flex flex-col items-center gap-1.5 w-[76px] text-center group active:scale-95 transition-transform"
              >
                <div className="w-14 h-14 rounded-2xl bg-[var(--paper)] border border-[var(--rule)] shadow-sm flex items-center justify-center relative overflow-hidden group-hover:border-[var(--brand-blue)] transition-colors">
                  {cat.image_url ? (
                    <Image
                      src={cat.image_url}
                      alt={cat.name}
                      width={56}
                      height={56}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center ${fallback.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[var(--ink)] leading-tight line-clamp-1">
                  {cat.name}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
