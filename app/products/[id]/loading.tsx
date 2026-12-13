export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <div className="h-14 border-b border-[var(--rule)]" />
      <div className="shell py-8 lg:py-12">
        <div className="grid lg:grid-cols-2 gap-10">
          <div className="aspect-square w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          <div className="space-y-4">
            <div className="h-4 w-24 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-10 w-3/4 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-8 w-40 bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-24 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-12 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
            <div className="h-12 w-full bg-[var(--paper-sunk)] animate-pulse rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  )
}
