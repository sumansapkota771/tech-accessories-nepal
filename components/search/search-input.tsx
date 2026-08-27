"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface SearchInputProps {
  defaultValue?: string
  placeholder?: string
  className?: string
  compact?: boolean
}

export function SearchInput({
  defaultValue = "",
  placeholder = "Search products...",
  className,
  compact,
}: SearchInputProps) {
  const [value, setValue] = useState(defaultValue)
  const router = useRouter()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = value.trim()
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Search products"
        className={cn(
          "w-full bg-muted border border-border/50 rounded-xl text-sm",
          compact ? "pl-9 pr-3 py-2" : "pl-10 pr-4 py-3",
          "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all"
        )}
      />
    </form>
  )
}
