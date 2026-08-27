"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

interface ScrollRevealProps {
  children: React.ReactNode
  className?: string
  /** Milliseconds to hold before this element joins the reveal. */
  delay?: number
  as?: "div" | "section" | "li" | "article"
}

/**
 * The site's one authored entrance: content lifts a short distance while a
 * small blur resolves, on an exponential ease-out. It runs once per element.
 *
 * The initial state is "in" (visible) so that SSR and no-JS readers always
 * see the finished page. Only after the client hydrates and confirms the
 * element is below the fold do we switch it to "out" briefly before the
 * observer fires and flips it back to "in".
 *
 * Content is visible by default in the stylesheet and only hidden inside a
 * `prefers-reduced-motion: no-preference` block, so a reader who has asked
 * for less motion sees the finished page rather than an empty one.
 */
export function ScrollReveal({ children, className, delay = 0, as = "div" }: ScrollRevealProps) {
  const Tag = as
  const ref = useRef<HTMLElement>(null)
  // Start "in" — the CSS only animates when data-reveal="out" → "in".
  // This prevents a flash of invisible content before useEffect runs.
  const [shown, setShown] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Don't animate for users who prefer reduced motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true)
      return
    }

    // Elements in or near the viewport on initial load reveal immediately
    // so the hero and above-the-fold content never flash invisible.
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.95) {
      setShown(true)
      return
    }

    // Element is below the fold — hide it so the scroll animation can play.
    setShown(false)

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      ref={ref as never}
      data-reveal={shown ? "in" : "out"}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
      className={cn(className)}
    >
      {children}
    </Tag>
  )
}

/**
 * Reveals its children one after another. Used for product rails and grids so
 * a row resolves as a row rather than as eight independent pops.
 */
export function ScrollRevealGroup({
  children,
  className,
  step = 60,
  as = "div",
}: {
  children: React.ReactNode[]
  className?: string
  step?: number
  as?: "div" | "ul"
}) {
  const Tag = as
  return (
    <Tag className={className}>
      {children.map((child, i) => (
        <ScrollReveal key={i} delay={Math.min(i, 7) * step} as={as === "ul" ? "li" : "div"}>
          {child}
        </ScrollReveal>
      ))}
    </Tag>
  )
}
