"use client"

import { Printer } from "lucide-react"

export function PrintButton({ label = "Download / Print" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex items-center gap-2 rounded-sm bg-[var(--signal)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  )
}
