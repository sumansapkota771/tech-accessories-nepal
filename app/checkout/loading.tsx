import { ShellPageSkeleton } from "@/components/ui/page-skeleton"

export default function Loading() {
  return (
    <ShellPageSkeleton>
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="h-96 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          <div className="h-40 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-80 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
        </div>
      </div>
    </ShellPageSkeleton>
  )
}
