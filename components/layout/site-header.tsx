import { Header } from "@/components/layout/header"
import { getSiteNav } from "@/lib/catalog"
import { getPromoBarContent } from "@/lib/site-content"

export async function SiteHeader() {
  const [nav, promo] = await Promise.all([getSiteNav(), getPromoBarContent()])
  return <Header nav={nav} announcement={{ text: promo.text, url: promo.url }} />
}