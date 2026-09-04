// Shape-neutral route skeletons used by app/**/loading.tsx files.
// Kept deliberately generic so they read as "loading" without fighting the
// real layout that replaces them on navigation.

function Bar({ className = "" }: { className?: string }) {
  return <div className={`bg-[var(--paper-sunk)] animate-pulse rounded-sm ${className}`} />
}

export function PageHeaderSkeleton() {
  return (
    <div className="mb-10 pb-8 border-b border-[var(--rule)] space-y-3">
      <Bar className="h-3 w-28" />
      <Bar className="h-9 w-2/3 max-w-md" />
      <Bar className="h-4 w-full max-w-lg" />
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="aspect-[4/5] w-full bg-[var(--paper-sunk)] animate-pulse rounded-[2px]" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-3/4" />
          <Bar className="h-5 w-24 mt-1" />
        </div>
      ))}
    </div>
  )
}

export function ShellPageSkeleton({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <div className="h-14 border-b border-[var(--rule)]" />
      <div className="shell py-8 lg:py-14">
        <PageHeaderSkeleton />
        {children ?? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Bar key={i} className="h-16 w-full" />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--paper)] md:pl-60">
      <div className="hidden md:block fixed inset-y-0 left-0 w-60 border-r border-[var(--rule)] bg-[var(--paper-sunk)]" />
      <div className="px-4 py-5 md:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <Bar className="h-8 w-40" />
          <Bar className="h-9 w-9 rounded-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Bar key={i} className="h-28" />
          ))}
        </div>
        <Bar className="h-64 w-full" />
      </div>
    </div>
  )
}
