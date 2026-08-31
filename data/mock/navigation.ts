import type { NavigationItemType, SiteNavNode } from "@/lib/types"
import { buildMockCategories } from "./categories"
import { buildMockBrands } from "./brands"

/**
 * Default storefront navigation used while DATA_SOURCE=mock.
 *
 * Mirrors the `header_main` menu shape produced from the database:
 * catalogue panels (category_menu / brand_menu) auto-fill from the mock
 * catalogue, exactly like the database path auto-fills category_menu and
 * brand_menu from the live tables.
 */
export function buildMockNav(): SiteNavNode[] {
  const categories = buildMockCategories().sort((a, b) => a.sort_order - b.sort_order)
  const brands = buildMockBrands().sort((a, b) => a.sort_order - b.sort_order)

  const categoryPanel: SiteNavNode = {
    id: "nav-categories",
    label: "Shop Categories",
    type: "category_menu",
    href: "/categories",
    badge: null,
    opensInNewTab: false,
    children: categories
      .filter((c) => !c.is_maker && c.is_active)
      .map((c) => ({
        id: c.id,
        label: c.name,
        type: ("link" as NavigationItemType),
        href: `/categories/${c.id}`,
        badge: null,
        opensInNewTab: false,
        children: [],
      })),
  }

  const brandPanel: SiteNavNode = {
    id: "nav-brands",
    label: "Brands",
    type: "brand_menu",
    href: "/brands",
    badge: null,
    opensInNewTab: false,
    children: brands.map((b) => ({
      id: b.id,
      label: b.name,
      type: ("link" as NavigationItemType),
      href: `/brands/${b.slug}`,
      badge: null,
      opensInNewTab: false,
      children: [],
    })),
  }

  const link = (
    id: string,
    label: string,
    href: string,
    badge: string | null = null,
    children: SiteNavNode[] = [],
  ): SiteNavNode => ({
    id,
    label,
    type: "link",
    href,
    badge,
    opensInNewTab: false,
    children,
  })

  const accessoriesGroup = link("nav-accessories", "Accessories", "/products", null, [
    link("acc-hubs", "Hubs & Docks", "/categories/acc-hubs"),
    link("acc-stands", "Laptop & Phone Stands", "/categories/acc-stands"),
    link("acc-webcams", "Webcams", "/categories/acc-webcams"),
    link("acc-protectors", "Screen Protectors", "/categories/acc-protectors"),
  ])

  return [
    categoryPanel,
    brandPanel,
    link("nav-pc-builder", "PC Builder", "/pc-builder", "New"),
    accessoriesGroup,
    link("nav-deals", "Deals", "/products"),
    link("nav-tech-articles", "Tech Articles", "/tech-articles"),
    link("nav-student-maker", "Student & Maker", "/student-maker"),
  ]
}