"use client"

import { useEffect } from "react"

/** Shown when the root layout itself fails, so it brings its own <html>. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>Something went wrong</h1>
        <p>Please try again. If it keeps happening, contact support.</p>
        {error.digest && <p style={{ color: "#666" }}>Reference: {error.digest}</p>}
        <button onClick={reset} style={{ padding: "0.6rem 1.2rem", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  )
}
