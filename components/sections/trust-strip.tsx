import { getTrustStripContent } from "@/lib/site-content"

export async function TrustStrip() {
  const content = await getTrustStripContent()
  const items = content.items

  if (!content.is_active || items.length === 0) return null

  return (
    <section className="border-y border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-8 py-6 lg:py-8">
          {items.map((item, i) => (
            <div key={i} className="flex flex-col gap-1.5 group">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-lg leading-none opacity-60 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                  {item.emoji}
                </span>
                <dt className="text-[0.875rem] font-bold text-[var(--ink)] tracking-[-0.01em] group-hover:text-[var(--signal-ink)] transition-colors">
                  {item.label}
                </dt>
              </div>
              <dd className="text-[0.75rem] text-[var(--ink-3)] leading-snug">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}