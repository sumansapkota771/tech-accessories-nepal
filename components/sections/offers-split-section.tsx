import Link from "next/link"
import Image from "next/image"
import { Icon } from "@iconify/react"
import { cn } from "@/lib/utils"
import { OfferSlider } from "@/components/sections/offer-slider"

export interface OfferSlide {
  id: string
  badge?: string
  title: string
  subtitle?: string
  cta_text?: string
  cta_url?: string
  gradient?: string
  image_url?: string
  show_text?: boolean
  product_id?: string
  price?: number
  original_price?: number
}

export interface AdSlide {
  id: string
  image_url: string
  link?: string
}

interface OffersSplitSectionProps {
  slides: OfferSlide[]
  ads?: AdSlide[]
  shopUrl?: string
  className?: string
}

function AdCard({ ad }: { ad: AdSlide }) {
  const href = ad.link
  const hasImage = Boolean(ad.image_url)

  const inner = (
    <>
      {hasImage ? (
        <Image
          src={ad.image_url}
          alt="Advert"
          fill
          sizes="(max-width: 1024px) 100vw, 33vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover/ads:scale-[1.06]"
        />
      ) : (
        <div className="absolute inset-0 bg-[var(--paper-sunk)] flex items-center justify-center">
          <span className="text-[0.625rem] font-bold uppercase tracking-widest text-[var(--ink-2)]">
            Ad slot
          </span>
        </div>
      )}

      {/* Legibility scrim + hover reveal */}
      {hasImage && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/0 via-black/0 to-black/0 group-hover/ads:from-black/45 group-hover/ads:via-black/10 transition-all duration-300" />
      )}

      {/* Arrow affordance reveals on hover */}
      {href && hasImage && (
        <div className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-white/95 border border-white/40 flex items-center justify-center opacity-0 translate-y-1.5 group-hover/ads:opacity-100 group-hover/ads:translate-y-0 transition-all duration-300 shadow-md z-10">
          <Icon icon="ph:arrow-up-right" className="h-4 w-4 text-[var(--ink)]" />
        </div>
      )}
    </>
  )

  const cardClass =
    "group/ads relative w-full h-full overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--paper-sunk)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[var(--rule-strong)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-300"

  // Whole card navigates when a link exists.
  if (!href) {
    return (
      <div className={cardClass} aria-label={hasImage ? "Advert" : "Ad place (add an image)"}>
        {inner}
      </div>
    )
  }

  const isExternal = href.startsWith("http")

  return (
    <div className={cardClass} aria-label="Advert">
      {inner}
      {isExternal ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open advert"
          className="absolute inset-0 z-[5]"
        />
      ) : (
        <Link href={href} aria-label="Open advert" className="absolute inset-0 z-[5]" />
      )}
    </div>
  )
}

export function OffersSplitSection({
  slides,
  ads = [],
  shopUrl = "/products",
  className,
}: OffersSplitSectionProps) {
  if (!slides || slides.length === 0) return null

  return (
    <section className={cn("w-full", className)}>
      <div className={cn("grid grid-cols-1 gap-4 sm:gap-5", ads.length > 0 && "md:grid-cols-2")}>
        {/* Left: auto-sliding offers carousel (Hukut-style) */}
        <OfferSlider slides={slides} className={ads.length === 0 ? "md:aspect-[3/1]" : undefined} />

        {/* Right: ad cards in a horizontal row — same height as the slider on every breakpoint.
            Mobile: the row shares the slider's 16:9 aspect so it matches its height.
            Desktop: md:h-full stretches the cards to the slider's height. */}
        {ads.length > 0 && (
          <div className="grid grid-cols-2 aspect-[16/9] md:aspect-auto md:h-full gap-3 sm:gap-5">
            {ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        )}
      </div>

      {/* Shop CTA below the offer tiles — mobile only */}
      <Link
        href={shopUrl}
        className="group/shop md:hidden mt-4 flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[var(--signal)] text-white text-sm font-bold tracking-wide hover:brightness-110 transition-[filter]"
      >
        Shop all offers
        <Icon
          icon="ph:arrow-right"
          className="h-4 w-4 transition-transform group-hover/shop:translate-x-1"
        />
      </Link>
    </section>
  )
}
