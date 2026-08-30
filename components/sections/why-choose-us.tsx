interface CommitmentItem {
  label: string
  detail: string
}

interface WhyChooseUsProps {
  badge?: string
  title?: string
  commitments?: CommitmentItem[]
}

const DEFAULT_COMMITMENTS: CommitmentItem[] = [
  {
    label: "100% Certified Authentic",
    detail:
      "Direct from official distributors with full manufacturer warranty and serial verification. No parallel imports.",
  },
  {
    label: "Same-Day Kathmandu Dispatch",
    detail:
      "Nationwide 2–4 day express tracked shipping. Cash on delivery available in all 77 districts.",
  },
  {
    label: "7-Day Return Window",
    detail:
      "Hassle-free inspection window with instant exchange or prompt refund on eligible orders.",
  },
  {
    label: "Real Tech Experts",
    detail:
      "Our team in Kathmandu verifies compatibility and answers product questions before you commit.",
  },
  {
    label: "Transparent Pricing",
    detail:
      "Direct import and distributor agreements. No inflated markups — just the genuine market price.",
  },
  {
    label: "eSewa, Khalti & COD",
    detail:
      "Instant eSewa, Khalti, bank transfer, or secure cash on delivery. Pay how Nepal pays.",
  },
]

export function WhyChooseUs({
  badge = "Our Commitments",
  title = "Engineered for trust across Nepal.",
  commitments = DEFAULT_COMMITMENTS,
}: WhyChooseUsProps) {
  const items = commitments && commitments.length > 0 ? commitments : DEFAULT_COMMITMENTS

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell py-16 lg:py-24">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-16">
          {/* Header */}
          <div className="lg:col-span-4">
            <p className="t-label text-[var(--ink-3)] uppercase tracking-wider mb-3">{badge}</p>
            <h2 className="font-display text-3xl lg:text-[2.5rem] font-bold tracking-[-0.03em] text-[var(--ink)] leading-[1.05]">
              {title}
            </h2>
          </div>

          {/* Commitment table */}
          <div className="lg:col-span-8">
            <dl className="divide-y divide-[var(--rule)]">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 sm:gap-8 py-5 first:pt-0 last:pb-0">
                  <dt className="sm:col-span-2 text-[0.9375rem] font-semibold text-[var(--ink)] tracking-[-0.01em]">
                    {item.label}
                  </dt>
                  <dd className="sm:col-span-3 t-body text-sm text-[var(--ink-2)] leading-relaxed">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
