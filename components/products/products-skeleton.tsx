export function ProductsSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
        <div className="h-4 w-32 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
        <div className="h-9 w-44 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
      </div>

      {/* Products Grid Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col space-y-3">
            {/* Image well */}
            <div className="relative aspect-[4/5] w-full bg-[var(--paper-sunk)] overflow-hidden animate-pulse">
              <div className="w-full h-full bg-[var(--paper-raised)]/60" />
            </div>

            {/* Meta & Title */}
            <div className="space-y-2 pt-1">
              <div className="h-3 w-16 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
              <div className="h-4 w-5/6 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
              <div className="h-3 w-2/3 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
            </div>

            {/* Price & Action */}
            <div className="flex items-center justify-between pt-1">
              <div className="h-4 w-20 bg-[var(--paper-raised)] animate-pulse rounded-sm" />
              <div className="h-7 w-7 rounded-sm bg-[var(--paper-raised)] animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

