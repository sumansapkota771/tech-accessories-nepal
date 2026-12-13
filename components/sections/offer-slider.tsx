"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Icon } from "@iconify/react"
import { cn } from "@/lib/utils"
import { formatNPR } from "@/lib/currency"
import type { OfferSlide } from "@/components/sections/offers-split-section"

interface OfferSliderProps {
  slides: OfferSlide[]
  autoSlideMs?: number
  className?: string
}

export function OfferSlider({
  slides,
  autoSlideMs = 5000,
  className,
}: OfferSliderProps) {
  const count = slides.length
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count])
  const next = useCallback(() => go(index + 1), [index, go])

  useEffect(() => {
    if (paused || count <= 1) return
    timerRef.current = setInterval(next, autoSlideMs)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [next, paused, count, autoSlideMs])

  if (count === 0) return null

  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--paper-sunk)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
        className,
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Slides */}
      <div
        className="flex h-full transition-transform duration-700 ease-[var(--ease-out)]"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide, i) => {
          const hasImage = Boolean(slide.image_url)
          const showText = hasImage ? slide.show_text !== false : true
          // Product slides open the product detail page directly.
          const slideHref = slide.product_id ? `/products/${slide.product_id}` : slide.cta_url
          return (
            <div
              key={slide.id}
              className="relative h-full w-full flex-shrink-0 overflow-hidden"
              aria-hidden={index !== i}
            >
              {hasImage ? (
                <Image
                  src={slide.image_url as string}
                  alt={slide.title}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
              ) : (
                <div
                  className="absolute inset-0"
                  style={{ background: slide.gradient || "var(--signal)" }}
                >
                  {/* The logo's cart, large and white, where there is no photograph. */}
                  <Image
                    src="/logo-mark.png"
                    alt=""
                    width={256}
                    height={256}
                    className="absolute -right-[4%] top-1/2 h-[115%] w-auto -translate-y-1/2 opacity-15 brightness-0 invert"
                  />
                </div>
              )}

              {showText && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
                  <div className="relative z-10 flex h-full flex-col justify-end gap-2 p-5 sm:p-7 max-w-[85%] sm:max-w-[80%]">
                    {slide.badge && (
                      <span className="inline-flex items-center self-start px-2 py-0.5 rounded-md bg-[var(--signal)] text-white text-[0.625rem] font-bold uppercase tracking-widest">
                        {slide.badge}
                      </span>
                    )}
                    <h3 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold leading-tight tracking-[-0.02em] text-white">
                      {slide.title}
                    </h3>
                    {slide.subtitle && (
                      <p className="text-sm sm:text-[0.9375rem] text-white/85 leading-snug">
                        {slide.subtitle}
                      </p>
                    )}
                    {slide.price != null && (
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-display text-lg sm:text-xl font-bold text-white">
                          {formatNPR(slide.price)}
                        </span>
                        {slide.original_price != null && slide.original_price > slide.price && (
                          <span className="text-xs sm:text-sm text-white/60 line-through">
                            {formatNPR(slide.original_price)}
                          </span>
                        )}
                      </div>
                    )}
                    {slide.cta_text && (
                      <span className="group/cta inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-lg bg-white text-neutral-900 text-xs font-bold hover:brightness-95 transition-[filter] w-fit">
                        {slide.cta_text}
                        <Icon
                          icon="ph:arrow-right"
                          className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5"
                        />
                      </span>
                    )}
                  </div>
                  {/* Whole slide navigates: product slides go straight to the product page */}
                  {slideHref && (
                    <Link
                      href={slideHref}
                      aria-label={`Open ${slide.title}`}
                      className="absolute inset-0 z-[15]"
                    />
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* Dots */}
      {count > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to offer ${i + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80",
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}