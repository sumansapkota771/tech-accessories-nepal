import { ShellPageSkeleton } from "@/components/ui/page-skeleton"

export default function Loading() {
  return (
    <ShellPageSkeleton>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="aspect-square bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
        ))}
      </div>
    </ShellPageSkeleton>
  )
}
