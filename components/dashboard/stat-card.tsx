import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const GRADIENTS = {
  primary: "linear-gradient(135deg, var(--signal) 0%, oklch(0.395 0.168 329.6) 100%)",
  secondary: "linear-gradient(135deg, var(--brand-green) 0%, oklch(0.40 0.10 170) 100%)",
  alert: "linear-gradient(135deg, var(--critical) 0%, oklch(0.53 0.18 35) 100%)",
} as const

interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon: ReactNode
  gradient?: keyof typeof GRADIENTS
  className?: string
}

export function StatCard({ title, value, description, icon, gradient, className }: StatCardProps) {
  if (gradient) {
    return (
      <div
        className={cn("rounded-sm p-5 text-white flex flex-col justify-between min-h-[8rem]", className)}
        style={{ backgroundImage: GRADIENTS[gradient] }}
      >
        <div className="flex items-start justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/75">{title}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-white/15 shrink-0">{icon}</span>
        </div>
        <div>
          <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
          {description && <p className="text-xs text-white/65 mt-0.5">{description}</p>}
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-5 flex flex-col justify-between min-h-[8rem]",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">{title}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[var(--paper-raised)] border border-[var(--rule)] text-[var(--ink-3)] shrink-0">
          {icon}
        </span>
      </div>
      <div>
        <p className="font-display text-2xl font-bold text-[var(--ink)] tabular-nums">{value}</p>
        {description && <p className="t-meta text-[var(--ink-3)] mt-0.5">{description}</p>}
      </div>
    </div>
  )
}
