interface StatItemProps {
  value: number
  suffix?: string
  label: string
}

interface AnimatedStatsProps {
  title?: string
  description?: string
  statistics?: StatItemProps[]
}

const DEFAULT_STATS: StatItemProps[] = [
  { value: 500, suffix: "+", label: "Products" },
  { value: 10000, suffix: "+", label: "Happy Customers" },
  { value: 98, suffix: "%", label: "Satisfaction Rate" },
  { value: 50, suffix: "+", label: "Verified Vendors" },
]

export function AnimatedStats({
  title = "Trusted by Thousands",
  description = "Building Nepal's most trusted tech accessories marketplace",
  statistics = DEFAULT_STATS,
}: AnimatedStatsProps) {
  const statsList = statistics && statistics.length > 0 ? statistics : DEFAULT_STATS

  return (
    <section className="border-y border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band-tight">
        <h2 className="t-heading text-[var(--ink)]">{title}</h2>
        <p className="t-body mt-2 max-w-2xl">{description}</p>
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {statsList.map((st, i) => (
            <div key={i} className="flex flex-col-reverse gap-1 border-t-2 border-[var(--rule)] pt-4">
              <dt className="text-sm font-medium text-[var(--ink-2)]">{st.label}</dt>
              <dd
                className={`font-display text-4xl lg:text-5xl font-bold tracking-[-0.03em] tabular-nums ${
                  i % 2 === 0 ? "text-[var(--signal-ink)]" : "text-[var(--brand-blue-ink)]"
                }`}
              >
                {st.value.toLocaleString("en-US")}
                {st.suffix}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
