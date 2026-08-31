import { createClient } from "@/lib/supabase/server"
import { IS_MOCK } from "@/lib/data-source"
import {
  OffersSplitSection,
  type OfferSlide,
  type AdSlide,
} from "@/components/sections/offers-split-section"

const MOCK_SLIDES: OfferSlide[] = [
  {
    id: "offer-1",
    badge: "Best Seller",
    title: "Fast 65W GaN Charger",
    subtitle: "Charge a laptop + phone simultaneously",
    cta_text: "Shop Chargers",
    cta_url: "/products?sort=newest",
    gradient: "linear-gradient(135deg, #4f2f8a 0%, #7b4bd6 100%)",
  },
  {
    id: "offer-2",
    badge: "New Arrival",
    title: "ANC Wireless Earbuds",
    subtitle: "Studio sound, all-day battery, active noise cancellation",
    cta_text: "Shop Audio",
    cta_url: "/products?sort=popular",
    gradient: "linear-gradient(135deg, #0e7490 0%, #22b8cf 100%)",
  },
  {
    id: "offer-3",
    badge: "Bundle Deal",
    title: "Cable & Adapter Kits",
    subtitle: "Braided cables + fast adapters for every device",
    cta_text: "Shop Kits",
    cta_url: "/products",
    gradient: "linear-gradient(135deg, #374151 0%, #6b7280 100%)",
  },
]

export async function FeaturedOffers() {
  let slides: OfferSlide[] = MOCK_SLIDES
  let ads: AdSlide[] = []

  if (!IS_MOCK) {
  try {
    const supabase = await createClient()

    // Offers -> auto-sliding carousel
    const { data: offersRow } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "offers")
      .maybeSingle()

    if (offersRow) {
      const isVisible = offersRow.is_active ?? true
      const published = offersRow.metadata?.published ?? true
      if (isVisible && published) {
        slides =
          Array.isArray(offersRow.metadata?.slides) && offersRow.metadata.slides.length > 0
            ? offersRow.metadata.slides
            : MOCK_SLIDES
      }

      // Enrich slides linked to a product with real name/price/image so product
      // slides open the product detail page directly with accurate data.
      const linkedIds = Array.from(
        new Set(slides.map((s) => s.product_id).filter((id): id is string => Boolean(id)))
      )
      if (linkedIds.length > 0) {
        const { data: products } = await supabase
          .from("products")
          .select("id, name, price, original_price, image_url, badge, is_active, is_deleted")
          .in("id", linkedIds)
        if (products) {
          const byId = new Map(products.map((p) => [p.id, p]))
          slides = slides.map((s) => {
            if (!s.product_id) return s
            const p = byId.get(s.product_id)
            if (!p || p.is_active === false || p.is_deleted) return s
            return {
              ...s,
              title: s.title || p.name,
              subtitle: s.subtitle || "Genuine product with fast delivery across Nepal",
              badge: s.badge || p.badge || "Product",
              image_url: s.image_url || p.image_url || undefined,
              price: p.price ?? undefined,
              original_price: p.original_price ?? undefined,
            }
          })
        }
      }
    }

    // Ads -> image-only cards with custom links
    const { data: adsRow } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "ads")
      .maybeSingle()

    if (adsRow) {
      const adsVisible = adsRow.is_active ?? true
      const adsPublished = adsRow.metadata?.published ?? true
      if (adsVisible && adsPublished && Array.isArray(adsRow.metadata?.ads)) {
        ads = adsRow.metadata.ads
      }
    }
  } catch (error) {
    console.error("Error fetching offers/ads section:", error)
  }
  }

  return <OffersSplitSection slides={slides} ads={ads} />
}
