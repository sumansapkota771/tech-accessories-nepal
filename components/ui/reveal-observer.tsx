"use client"

import { useEffect } from "react"

/**
 * Wires up the [data-reveal] animation system.
 * The CSS already defines the transitions; this component
 * adds `data-reveal="in"` when an element enters the viewport,
 * triggering the transition defined in globals.css.
 *
 * Respects prefers-reduced-motion — if the user prefers reduced
 * motion, the browser won't run the transition anyway (per the
 * @media (prefers-reduced-motion: no-preference) guard in CSS).
 */
export function RevealObserver() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]")
    if (!els.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-reveal", "in")
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    )

    for (const el of els) {
      observer.observe(el)
    }

    return () => observer.disconnect()
  }, [])

  return null
}
