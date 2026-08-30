import { CheckCircle2 } from "lucide-react"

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
      <div className="shell py-20 lg:py-28">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-20">
          {/* Header with enhanced presentation */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start space-y-4">
            <span className="inline-block px-2.5 py-1 text-[0.6875rem] font-bold text-[var(--signal-ink)] uppercase tracking-[0.15em] bg-[var(--signal-wash)] rounded-sm border border-[var(--signal)]/20">
              {badge}
            </span>
            <h2 className="font-display text-[clamp(2rem,4.5vw,2.75rem)] font-bold tracking-[-0.035em] text-[var(--ink)] leading-[1.02]">
              {title}
            </h2>
            <p className="text-sm text-[var(--ink-2)] leading-relaxed">
              Every order backed by authentic sourcing, verified compatibility, and local support right here in Kathmandu.
            </p>
          </div>

          {/* Commitment cards with distinct numbered hierarchy and color accents */}
          <div className="lg:col-span-8">
            <div className="grid sm:grid-cols-2 gap-4">
              {items.map((item, i) => (
                <div
                  key={i}
                  data-reveal
                  style={{ "--reveal-delay": `${i * 60}ms` } as React.CSSProperties}
                  className="group relative p-6 bg-transparent border border-[var(--rule)] rounded-sm hover:border-[var(--signal)]/40 hover:shadow-sm transition-all duration-300 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[var(--signal-ink)] px-2 py-0.5 rounded-sm bg-[var(--signal-wash)]">
                      0{i + 1}
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-[var(--brand-green)] opacity-60 group-hover:opacity-100 transition-opacity" />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-[1.0625rem] font-bold text-[var(--ink)] tracking-[-0.015em] group-hover:text-[var(--signal-ink)] transition-colors">
                      {item.label}
                    </h3>
                    <p className="text-[0.8125rem] text-[var(--ink-2)] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
