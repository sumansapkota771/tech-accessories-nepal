import { createClient } from "@/lib/supabase/server"

interface Stats {
  visible: boolean
  title: string | null
  description: string | null
  products: number
  vendors: number
  customers: number
  reviews: number
  positive_reviews: number
}

/** A percentage from a handful of reviews says nothing, so wait for a few. */
const MIN_REVIEWS_FOR_RATE = 5

function toItems(stats: Stats) {
  const count = (value: number, one: string, many: string) => ({
    value,
    text: value.toLocaleString("en-US"),
    label: value === 1 ? one : many,
  })
  const items = [
    count(stats.products, "Product listed", "Products listed"),
    count(stats.vendors, "Verified seller", "Verified sellers"),
    count(stats.customers, "Customer served", "Customers served"),
  ]
  if (stats.reviews >= MIN_REVIEWS_FOR_RATE) {
    const percent = Math.round((stats.positive_reviews / stats.reviews) * 100)
    items.push({ value: percent, text: `${percent}%`, label: `Of ${stats.reviews.toLocaleString("en-US")} reviews rate 4 stars or more` })
  }
  return items.filter((item) => item.value > 0)
}

export async function MarketplaceStats() {
  const supabase = await createClient()
  const { data } = await supabase.rpc("marketplace_stats")
  // No figures means no section: never fall back to made-up ones.
  const stats = data as Stats | null
  if (!stats?.visible) return null
  const items = toItems(stats)
  if (items.length === 0) return null

  return (
    <section className="border-y border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band-tight">
        <h2 className="t-heading text-[var(--ink)]">{stats.title || "The marketplace today"}</h2>
        {stats.description && <p className="t-body mt-2 max-w-2xl">{stats.description}</p>}
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {items.map((item, i) => (
            <div key={item.label} className="flex flex-col-reverse justify-end gap-1 border-t-2 border-[var(--rule)] pt-4">
              <dt className="text-sm font-medium text-[var(--ink-2)]">{item.label}</dt>
              <dd
                className={`font-display text-4xl lg:text-5xl font-bold tracking-[-0.03em] tabular-nums ${
                  i % 2 === 0 ? "text-[var(--signal-ink)]" : "text-[var(--brand-blue-ink)]"
                }`}
              >
                {item.text}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
