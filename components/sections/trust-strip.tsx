import { BadgeCheck, Banknote, Headset, RotateCcw, Zap, type LucideIcon } from "lucide-react"
import { getTrustStripContent } from "@/lib/site-content"

// Admins type an emoji for each item; the common ones are drawn as icons.
const ICONS: Record<string, LucideIcon> = {
  "💳": Banknote,
  "💵": Banknote,
  "⚡": Zap,
  "↩": RotateCcw,
  "✓": BadgeCheck,
  "✔": BadgeCheck,
  "📞": Headset,
}

export async function TrustStrip() {
  const content = await getTrustStripContent()
  const items = content.items

  if (!content.is_active || items.length === 0) return null

  return (
    <section className="border-y border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-8 py-6 lg:py-8">
          {items.map((item, i) => {
            const Glyph = ICONS[item.emoji?.replace(/\uFE0F/g, "")]
            return (
              <div key={i} className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--brand-blue-wash)] text-[var(--brand-blue-ink)]" aria-hidden="true">
                  {Glyph ? <Glyph className="size-5" strokeWidth={1.75} /> : item.emoji}
                </span>
                <div>
                  <dt className="text-[0.875rem] font-bold text-[var(--ink)] tracking-[-0.01em]">{item.label}</dt>
                  <dd className="mt-0.5 text-[0.75rem] text-[var(--ink-2)] leading-snug">{item.detail}</dd>
                </div>
              </div>
            )
          })}
        </dl>
      </div>
    </section>
  )
}