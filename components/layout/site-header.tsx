import { Header } from "@/components/layout/header"
import { getSiteNav } from "@/lib/catalog"

export async function SiteHeader() {
  const nav = await getSiteNav()
  return <Header nav={nav} />
}