import type { Metadata } from "next"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { PcBuilder, type PcBuilderSlot } from "@/components/pc-builder/pc-builder"
import { getActiveProducts, getCategorySummaries } from "@/lib/catalog"
import { getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { formatNPR } from "@/lib/currency"
import { Boxes, Check, Megaphone, SlidersHorizontal, Truck } from "lucide-react"

export const metadata: Metadata = {
  title: "PC Builder — Compose Your Build",
  description:
    "Pick a processor, graphics card, RAM, storage and power supply, add a monitor, keyboard and mouse — see the total instantly and add your whole build to the cart.",
  alternates: { canonical: getCanonicalUrl("/pc-builder") },
}

export const revalidate = 300

const SLOT_CATEGORIES: { key: string; categoryId: string; label: string; optional?: boolean }[] = [
  { key: "cpu", categoryId: "cmp-cpus", label: "Processor" },
  { key: "gpu", categoryId: "cmp-gpus", label: "Graphics card" },
  { key: "ram", categoryId: "cmp-ram", label: "Memory" },
  { key: "storage", categoryId: "cmp-ssds", label: "Storage" },
  { key: "psu", categoryId: "cmp-psus", label: "Power supply" },
  { key: "monitor", categoryId: "cmp-monitors", label: "Monitor", optional: true },
  { key: "keyboard", categoryId: "cmp-keyboards", label: "Keyboard", optional: true },
  { key: "mouse", categoryId: "cmp-mice", label: "Mouse", optional: true },
]

export default async function PcBuilderPage() {
  const [products, categories] = await Promise.all([getActiveProducts(), getCategorySummaries()])

  const categoryName = new Map(categories.map((c) => [c.id, c.name]))

  const slots: PcBuilderSlot[] = SLOT_CATEGORIES.map((slot) => ({
    key: slot.key,
    label: slot.label,
    optional: slot.optional,
    categoryId: slot.categoryId,
    categoryName: categoryName.get(slot.categoryId) ?? slot.label,
    products: products
      .filter((p) => p.category_id === slot.categoryId)
      .map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        image_url: p.image_url,
        brand: p.brand,
      })),
  })).filter((slot) => slot.products.length > 0)

  const total = slots.reduce((sum, slot) => sum + slot.products[0].price, 0)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <JsonLdScript
        data={getBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "PC Builder", url: "/pc-builder" },
        ])}
      />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "PC Builder" }]} />
        </div>

        {/* Hero */}
        <section className="shell pb-12 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-7 space-y-6">
              <p className="t-label text-[var(--secondary)] uppercase tracking-widest">Configure · Compare · Build</p>
              <h1 className="font-display text-[clamp(2.25rem,6vw,4rem)] font-bold tracking-[-0.04em] leading-[1.02] text-[var(--ink)]">
                PC Builder
              </h1>
              <p className="text-[var(--ink-2)] text-[clamp(1rem,1.5vw,1.25rem)] leading-relaxed max-w-xl">
                Compose a custom desktop around real parts in our catalogue. Choose each component, watch the total add
                up, and add the whole build to your cart in one click.
              </p>
              <div className="flex items-center gap-6 flex-wrap">
                <span className="inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[var(--ink)]">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--signal-wash)] text-[var(--signal-ink)]">
                    <Boxes className="h-4 w-4" />
                  </span>
                  {slots.length} component categories
                </span>
                <span className="inline-flex items-center gap-2 text-[0.875rem] font-semibold text-[var(--ink)]">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--signal-wash)] text-[var(--signal-ink)]">
                    <SlidersHorizontal className="h-4 w-4" />
                  </span>
                  From {formatNPR(total)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6">
              <div className="space-y-4">
                {[
                  {
                    icon: Check,
                    title: "Real catalogue parts",
                    body: "Every option is a live product with an in-stock code, warranty and price you'll actually pay.",
                  },
                  {
                    icon: Truck,
                    title: "One order, one delivery",
                    body: "Add the finished build to your cart and check out like any other Tech Accessories Nepal order.",
                  },
                  {
                    icon: Megaphone,
                    title: "Compatibility-first",
                    body: "We keep each slot to components that work together, so every combination is buildable.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--signal-wash)] text-[var(--signal-ink)]">
                      <item.icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </span>
                    <div>
                      <p className="t-label text-[var(--ink)]">{item.title}</p>
                      <p className="t-meta text-[var(--ink-2)]">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Builder */}
        <section className="shell pb-20 lg:pb-24">
          <PcBuilder slots={slots} />
        </section>
      </main>
      <Footer />
    </div>
  )
}