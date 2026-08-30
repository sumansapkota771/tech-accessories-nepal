export function ProductsSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
        <div className="h-4 w-32 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
        <div className="h-9 w-44 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
      </div>

      {/* Products Grid Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex flex-col space-y-3" style={{ animationDelay: `${i * 50}ms` }}>
            {/* Image skeleton */}
            <div className="relative aspect-[4/5] w-full bg-[var(--paper-sunk)] rounded-[2px] overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[var(--paper-raised)]/40 to-transparent animate-shimmer"
                   style={{ backgroundSize: '200% 100%' }} />
            </div>

            {/* Content skeleton */}
            <div className="space-y-2 px-1">
              <div className="h-4 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
              <div className="h-4 w-3/4 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />

              {/* Meta row */}
              <div className="flex items-center justify-between pt-1">
                <div className="h-3 w-20 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
                <div className="h-3 w-12 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
              </div>

              {/* Price skeleton */}
              <div className="h-5 w-24 bg-[var(--paper-sunk)] animate-pulse rounded-sm mt-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

