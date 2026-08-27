"use client"

import { useEffect } from "react"

export function SkipToContent() {
  useEffect(() => {
    const main = document.querySelector("main")
    if (main && !main.id) {
      main.id = "main-content"
    }
  }, [])

  return (
    <a href="#main-content" className="skip-to-content">
      Skip to main content
    </a>
  )
}
