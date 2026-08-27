import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

export function StorytellingSection() {
  const stories = [
    {
      num: "01",
      title: "Precision-certified hardware",
      description:
        "Every cable, charger, and audio device meets international safety and durability standards. No compromised components, no counterfeit chips.",
      link: "/about",
      linkText: "Our testing process",
    },
    {
      num: "02",
      title: "Direct from authorized distributors",
      description:
        "We bypass grey-market imports by sourcing directly from verified manufacturers and authorized regional distributors across Asia and North America.",
      link: "/products",
      linkText: "Explore verified gear",
    },
    {
      num: "03",
      title: "Shipped across Nepal",
      description:
        "Same-day dispatch from Kathmandu Valley. Secure cash-on-delivery to over 50 districts, with every order inspected, sealed, and under warranty.",
      link: "/about",
      linkText: "How delivery works",
    },
  ]

  return (
    <section className="relative bg-[var(--paper-sunk)] border-b border-[var(--rule)]">
      <div className="shell py-20 lg:py-28">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-start">
          {/* Left: Sticky Visual Anchor */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            <div className="space-y-4">
              <p className="t-label text-[var(--ink-3)] uppercase tracking-wider">
                The Standard
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.05] tracking-[-0.032em] text-[var(--ink)]">
                How we re-engineer accessory commerce in Nepal.
              </h2>
              <p className="t-body text-base text-[var(--ink-2)] leading-relaxed max-w-sm">
                Kathmandu is flooded with disposable tech accessories. We set out to build the opposite: curated, authentic, built to last.
              </p>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--paper)] hidden sm:block">
              <Image
                src="/placeholder.svg?height=600&width=800"
                alt="Genuine hardware — inspected in Nepal"
                fill
                sizes="(min-width: 1024px) 38vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)]/35 to-transparent" />
              <p className="absolute bottom-4 left-4 right-4 text-white text-xs font-medium tracking-wide">
                Verified genuine hardware · Inspected in Nepal
              </p>
            </div>
          </div>

          {/* Right: Editorial numbered rows */}
          <div className="lg:col-span-7 space-y-0 lg:pt-2">
            {stories.map((item, idx) => (
              <div
                key={idx}
                className={`py-8 ${idx < stories.length - 1 ? "border-b border-[var(--rule)]" : ""}`}
              >
                <div className="flex items-baseline gap-5">
                  <span className="font-display text-[2.5rem] font-bold text-[var(--rule-strong)] leading-none shrink-0 tabular-nums">
                    {item.num}
                  </span>
                  <div className="space-y-2.5">
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="t-body text-[var(--ink-2)] text-base leading-relaxed">
                      {item.description}
                    </p>
                    <Link
                      href={item.link}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                    >
                      <span>{item.linkText}</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
