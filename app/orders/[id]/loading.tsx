import { ShellPageSkeleton } from "@/components/ui/page-skeleton"

export default function Loading() {
  return (
    <ShellPageSkeleton>
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-48 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          <div className="h-80 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          ))}
        </div>
      </div>
    </ShellPageSkeleton>
  )
}
