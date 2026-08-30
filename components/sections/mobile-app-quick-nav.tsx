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

const DEFAULT_QUICK_CATEGORIES = [
  { id: "chargers", name: "Fast Chargers", icon: Zap, color: "from-amber-500/20 to-orange-500/20", text: "text-amber-600 dark:text-amber-400" },
  { id: "audio", name: "Audio Gear", icon: Headphones, color: "from-purple-500/20 to-indigo-500/20", text: "text-purple-600 dark:text-purple-400" },
  { id: "cases", name: "Cases & Glass", icon: Shield, color: "from-blue-500/20 to-cyan-500/20", text: "text-blue-600 dark:text-blue-400" },
  { id: "powerbanks", name: "Power Banks", icon: BatteryCharging, color: "from-emerald-500/20 to-teal-500/20", text: "text-emerald-600 dark:text-emerald-400" },
  { id: "laptop", name: "Laptop Hubs", icon: Laptop, color: "from-rose-500/20 to-pink-500/20", text: "text-rose-600 dark:text-rose-400" },
  { id: "gaming", name: "Gaming Gear", icon: Gamepad2, color: "from-violet-500/20 to-fuchsia-500/20", text: "text-violet-600 dark:text-violet-400" },
]

export function MobileAppQuickNav({ categories = [] }: { categories?: any[] }) {
  const displayCategories = categories.length > 0 ? categories.slice(0, 8) : DEFAULT_QUICK_CATEGORIES

  return (
    <div className="md:hidden py-4 border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)]">
            Explore Categories
          </h3>
          <Link
            href="/categories"
            className="text-[11px] font-semibold text-[var(--signal-ink)] inline-flex items-center gap-1"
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
                <div className="w-14 h-14 rounded-2xl bg-[var(--paper)] border border-[var(--rule)] shadow-sm flex items-center justify-center relative overflow-hidden group-hover:border-[var(--signal)]/40 transition-colors">
                  {cat.image_url ? (
                    <Image
                      src={cat.image_url}
                      alt={cat.name}
                      width={56}
                      height={56}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${fallback.color} flex items-center justify-center ${fallback.text}`}>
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
