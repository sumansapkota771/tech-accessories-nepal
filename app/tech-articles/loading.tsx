import { ShellPageSkeleton } from "@/components/ui/page-skeleton"

export default function Loading() {
  return (
    <ShellPageSkeleton>
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[16/10] bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-5 w-3/4 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-4 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          </div>
        ))}
      </div>
    </ShellPageSkeleton>
  )
}
