import { createClient } from "@/lib/supabase/server"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"
import type {
  Product,
  Brand,
  SiteNavNode,
  NavigationItem,
  NavigationItemType,
  HomepageSection,
  MakerProject,
  BlogPost,
  BlogAuthor,
  BlogCategory,
  Review,
  Category,
} from "@/lib/types"
import type {
  CategorySummary,
  BrandSummary,
  ResolvedHomepageSection,
  PostSummary,
  ProductFilterParams,
} from "./catalog"

// Reusable position to reduce payload size everywhere a product card is rendered.
const PRODUCT_SELECT = `
  id, name, description, price, original_price, category_id, image_url, images,
  stock_quantity, is_featured, is_active, is_deleted, brand, sku, condition,
  warranty, video_url, delivery_info, low_stock_threshold, variants,
  product_status, created_at,
  categories ( id, name, slug, is_maker, maker_group )
`

const publishedPosts = new Set(["published"])

export const pick = <T extends { id: string }>(pool: T[], ids: string[], limit: number): T[] => {
  const byId = new Map(pool.map((item) => [item.id, item]))
  return ids.map((id) => byId.get(id)).filter((p): p is T => Boolean(p)).slice(0, limit)
}

export const orderBy = <T extends { id: string }>(pool: T[], rank: Map<string, number>, fallback: T[]) => {
  const byId = new Map(pool.map((p) => [p.id, p]))
  const ranked = [...rank.entries()]
    .map(([id, score]) => byId.get(id))
    .filter((p): p is T => Boolean(p))
    .sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0))
  return ranked.length > 0 ? ranked : fallback
}

export async function getActiveProducts(): Promise<Product[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("is_deleted", false)
    .eq("product_status", "published")
    .order("created_at", { ascending: false })
  return (data ?? []) as unknown as Product[]
}

async function withRatings(products: Product[]): Promise<Product[]> {
  if (products.length === 0) return products
  const supabase = await createClient()
  const ratings = await getProductRatings(supabase, products.map((p) => p.id))
  return attachRatings(products, ratings)
}

// ---------------------------------------------------------------------------
// Category + brand summaries (with real live product counts)
// ---------------------------------------------------------------------------

export async function getCategorySummaries(): Promise<CategorySummary[]> {
  const [supabase, products] = await Promise.all([createClient(), getActiveProducts()])
  const { data: cats } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, is_maker, maker_group, is_active, parent_id, sort_order")
    .order("sort_order")
  const counts = new Map<string, number>()
  for (const p of products) {
    if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1)
  }
  return (cats ?? [])
    .filter((c) => c.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image_url: c.image_url,
      is_maker: c.is_maker,
      maker_group: c.maker_group,
      product_count: counts.get(c.id) ?? 0,
    }))
}

export async function getBrandSummaries(): Promise<BrandSummary[]> {
  const [supabase, products] = await Promise.all([createClient(), getActiveProducts()])
  const { data: brands } = await supabase
    .from("brands")
    .select("id, name, slug, description, logo_url, sort_order")
    .eq("is_active", true)
    .order("sort_order")
  const counts = new Map<string, number>()
  for (const p of products) {
    if (p.brand) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1)
  }
  return (brands ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    description: b.description,
    logo_url: b.logo_url,
    product_count: counts.get(b.name) ?? 0,
  }))
}

// ---------------------------------------------------------------------------
// Navigation — single source of truth for the storefront header
// ---------------------------------------------------------------------------

export const FALLBACK_NAV: SiteNavNode[] = [
  { id: "shop", label: "Shop", type: "link", href: "/products", badge: null, opensInNewTab: false, children: [] },
  { id: "categories", label: "Categories", type: "link", href: "/categories", badge: null, opensInNewTab: false, children: [] },
  { id: "new", label: "New", type: "link", href: "/products?sort=newest", badge: null, opensInNewTab: false, children: [] },
  { id: "journal", label: "Journal", type: "link", href: "/tech-articles", badge: null, opensInNewTab: false, children: [] },
]

export async function getSiteNav(): Promise<SiteNavNode[]> {
  try {
    const supabase = await createClient()
    const { data: menu } = await supabase
      .from("navigation_menus")
      .select("id")
      .eq("key", "header_main")
      .eq("is_active", true)
      .maybeSingle()

    if (!menu) return FALLBACK_NAV

    const { data: raw } = await supabase
      .from("navigation_items")
      .select("*")
      .eq("menu_id", menu.id)
      .eq("is_active", true)
      .order("sort_order")

    if (!raw || raw.length === 0) return FALLBACK_NAV

    const [cats, brands] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, parent_id, is_maker, sort_order")
        .eq("is_active", true)
        .order("sort_order")
        .then(({ data }) => data ?? []),
      supabase
        .from("brands")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order")
        .then(({ data }) => data ?? []),
    ])
    const brandRows = brands as { id: string; name: string; slug: string }[]
    const categoryRows = cats as { id: string; name: string; slug: string | null; parent_id: string | null; is_maker: boolean; sort_order: number }[]

    const items = raw.map((item) => ({ ...item, children: [] as NavigationItem[] }))
    const top = items.filter((i) => !i.parent_id)
    const byParent = new Map<string, NavigationItem[]>()
    for (const item of items) {
      if (item.parent_id) {
        const list = byParent.get(item.parent_id) ?? []
        list.push(item)
        byParent.set(item.parent_id, list)
      }
    }

    const brandById = new Map(brandRows.map((b) => [b.id, b]))

    // Auto-generated catalogue panels (categories / brands) — new catalogue
    // entries appear here automatically without any navigation edits.
    const autoCategories: SiteNavNode[] = categoryRows
      .filter((c) => !c.is_maker)
      .map((c) => ({
        id: c.id,
        label: c.name,
        type: "category" as NavigationItemType,
        href: `/categories/${c.id}`,
        badge: null,
        opensInNewTab: false,
        children: [],
      }))

    const autoBrands: SiteNavNode[] = brandRows.map((b) => ({
      id: b.id,
      label: b.name,
      type: "link" as NavigationItemType,
      href: `/brands/${b.slug}`,
      badge: null,
      opensInNewTab: false,
      children: [],
    }))

    const resolveHref = (item: NavigationItem): string | null => {
      switch (item.type) {
        case "link":
          return item.url
        case "category":
          return item.category_id ? `/categories/${item.category_id}` : item.url
        case "brand": {
          if (item.brand_id) {
            const b = brandById.get(item.brand_id)
            if (b && b.slug) return `/brands/${b.slug}`
          }
          return item.url
        }
        default:
          return item.url
      }
    }

    const toNode = (item: NavigationItem): SiteNavNode => {
      const children = (byParent.get(item.id) ?? []).sort((a, b) => a.sort_order - b.sort_order).map(toNode)
      const autoChildren = item.type === "category_menu" ? autoCategories : item.type === "brand_menu" ? autoBrands : []
      return {
        id: item.id,
        label: item.label,
        type: item.type,
        href: resolveHref(item),
        badge: item.badge,
        opensInNewTab: item.opens_in_new_tab,
        children: [...autoChildren, ...children],
      }
    }

    return top.sort((a, b) => a.sort_order - b.sort_order).map(toNode)
  } catch {
    return FALLBACK_NAV
  }
}

// ---------------------------------------------------------------------------
// Homepage — ordered, admin-configurable sections
// ---------------------------------------------------------------------------

export async function getHomepageData(): Promise<ResolvedHomepageSection[]> {
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from("homepage_sections")
    .select("*")
    .order("display_order")

  if (!rows || rows.length === 0) return []

  const sections: HomepageSection[] = rows as HomepageSection[]

  const [products, categories, brands, featured, posts, ctaRows, best] =
    await Promise.all([
      getActiveProducts(),
      getCategorySummaries(),
      getBrandSummaries(),
      supabase
        .from("products")
        .select("id")
        .eq("is_featured", true)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .eq("product_status", "published")
        .then(({ data }) => data ?? []),
      supabase
        .from("blog_posts")
        .select("id, title, slug, excerpt, cover_image, cover_alt, reading_time, published_at, author:blog_authors(name)")
        .eq("status", "published")
        .then(({ data }) => data ?? []),
      supabase
        .from("homepage_content")
        .select("*")
        .eq("is_active", true)
        .then(({ data }) => data ?? []),
      supabase
        .from("order_items")
        .select("product_id, quantity, orders!inner(status)")
        .then(({ data }) => data ?? []),
    ])

  const bestRows = best as unknown as { product_id: string; quantity: number; orders: { status: string } | { status: string }[] | null }[]
  const sold = new Map<string, number>()
  for (const row of bestRows) {
    const st = Array.isArray(row.orders) ? row.orders[0]?.status : row.orders?.status
    if (st === "cancelled") continue
    sold.set(row.product_id, (sold.get(row.product_id) ?? 0) + row.quantity)
  }

  const reviews = await supabase
    .from("reviews")
    .select("product_id")
    .eq("is_hidden", false)
  const reviewRank = new Map<string, number>()
  for (const r of (reviews.data ?? []) as { product_id: string }[]) {
    reviewRank.set(r.product_id, (reviewRank.get(r.product_id) ?? 0) + 1)
  }

  const ctaRow = (ctaRows as unknown as { section_type: string; title: string | null; description: string | null; cta_primary_text: string | null; cta_primary_url: string | null; cta_secondary_text: string | null; cta_secondary_url: string | null; metadata: { trust_points?: string[] } | null }[]).find(
    (r) => r.section_type === "cta",
  )
  const cta = ctaRow
    ? {
        title: ctaRow.title,
        description: ctaRow.description,
        cta_primary_text: ctaRow.cta_primary_text,
        cta_primary_url: ctaRow.cta_primary_url,
        cta_secondary_text: ctaRow.cta_secondary_text,
        cta_secondary_url: ctaRow.cta_secondary_url,
        trust_points: ctaRow.metadata?.trust_points ?? null,
      }
    : undefined

  const postRows = posts as unknown as {
    id: string
    title: string
    slug: string
    excerpt: string | null
    cover_image: string | null
    cover_alt: string | null
    reading_time: number
    published_at: string | null
    author: { name: string } | { name: string }[] | null
  }[]

  const postSummaries: PostSummary[] = postRows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    cover_image: p.cover_image,
    cover_alt: p.cover_alt,
    reading_time: p.reading_time,
    published_at: p.published_at,
    author_name: Array.isArray(p.author) ? p.author[0]?.name ?? null : p.author?.name ?? null,
  }))

  const featuredIds = new Set((featured as unknown as { id: string }[]).map((p) => p.id))
  const inStock = products.filter((p) => p.stock_quantity > 0)
  const fallbackOrder = featuredIds.size > 0
    ? products.filter((p) => featuredIds.has(p.id))
    : inStock.length > 0
      ? inStock
      : products

  const deals = products.filter((p) => p.original_price != null && p.original_price > p.price)

  const activeCats = categories.filter((c) => !c.is_maker && c.product_count > 0)
  const topCategory = [...activeCats].sort((a, b) => b.product_count - a.product_count)[0]
  const usableBrands = brands.filter((b) => b.product_count > 0)
  const topBrand = [...usableBrands].sort((a, b) => b.product_count - a.product_count)[0]
  const makerCats = categories.filter((c) => c.is_maker)

  const resolveProducts = async (section: HomepageSection, source: Product[]): Promise<Product[]> => {
    const manualIds = section.product_ids ?? []
    const excluded = new Set(section.excluded_product_ids ?? [])
    if (section.source === "manual" && manualIds.length > 0) {
      return pick(source, manualIds, Math.max(section.product_count, manualIds.length))
    }
    let base = source
    if (section.source === "hybrid" && manualIds.length > 0) {
      const picked = pick(source, manualIds, manualIds.length)
      const pickedIds = new Set(picked.map((p) => p.id))
      base = [...picked, ...source.filter((p) => !pickedIds.has(p.id))]
    }
    const filtered = base.filter((p) => !excluded.has(p.id))
    return filtered.slice(0, section.product_count)
  }

  const resolved: ResolvedHomepageSection[] = []

  for (const section of sections) {
    if (!section.is_active) continue
    const entry: ResolvedHomepageSection = { section }

    switch (section.section_type) {
      case "hero":
      case "trust":
      case "testimonials":
        break
      case "category_discovery":
        entry.categories = activeCats
        break
      case "best_sellers":
        entry.products = await withRatings(await resolveProducts(section, orderBy(products, sold, fallbackProducts2(featuredIds, inStock, products))))
        break
      case "trending":
        entry.products = await withRatings(await resolveProducts(section, orderBy(products, reviewRank, fallbackProducts2(featuredIds, inStock, products))))
        break
      case "deals":
        entry.products = await withRatings(await resolveProducts(section, deals))
        break
      case "new_arrivals":
        entry.products = await withRatings(await resolveProducts(section, products))
        break
      case "featured":
        entry.products = await withRatings(await resolveProducts(section, fallbackProducts2(featuredIds, inStock, products)))
        break
      case "popular_category":
        if (!topCategory) break
        entry.category = topCategory
        entry.products = await withRatings(await resolveProducts(section, products.filter((p) => p.category_id === topCategory.id)))
        break
      case "popular_brand":
        if (!topBrand) break
        entry.brand = topBrand
        entry.products = await withRatings(await resolveProducts(section, products.filter((p) => p.brand === topBrand.name)))
        break
      case "student_maker":
        entry.makerCategories = makerCats
        break
      case "articles":
        entry.posts = postSummaries.slice(0, section.product_count || 4)
        break
      case "cta":
        entry.cta = cta
        break
      default:
        break
    }

    resolved.push(entry)
  }

  return resolved
}

function fallbackProducts2(featuredIds: Set<string>, inStock: Product[], products: Product[]): Product[] {
  return featuredIds.size > 0
    ? products.filter((p) => featuredIds.has(p.id))
    : inStock.length > 0
      ? inStock
      : products
}

// ---------------------------------------------------------------------------
// Brands + maker routes
// ---------------------------------------------------------------------------

export async function getBrandPage(brandSlug: string): Promise<{ brand: Brand; products: Product[] } | null> {
  const supabase = await createClient()
  const { data: brand } = await supabase.from("brands").select("*").eq("slug", brandSlug).eq("is_active", true).maybeSingle()
  if (!brand) return null
  const products = await getActiveProducts()
  const filtered = products.filter((p) => p.brand && p.brand.toLowerCase() === brand.name.toLowerCase())
  return { brand: brand as Brand, products: await withRatings(filtered) }
}

export async function getMakerProjects(): Promise<MakerProject[]> {
  const supabase = await createClient()
  const { data } = await supabase.from("maker_projects").select("*").eq("is_active", true).order("sort_order")
  return (data ?? []) as MakerProject[]
}

// ---------------------------------------------------------------------------
// Articles / guides — used to surface content-linking on product + brand pages
// ---------------------------------------------------------------------------

export async function getGuidesForProduct(productId: string): Promise<PostSummary[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("blog_posts")
    .select("id, title, slug, excerpt, cover_image, cover_alt, reading_time, published_at, author:blog_authors(name)")
    .eq("status", "published")
    .filter("related_products", "cs", `["${productId}"]`)
  return ((data ?? []) as any[]).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    cover_image: p.cover_image,
    cover_alt: p.cover_alt,
    reading_time: p.reading_time,
    published_at: p.published_at,
    author_name: p.author?.name ?? null,
  }))
}

export async function getPublishedPosts(limit = 50): Promise<(BlogPost & { author?: BlogAuthor })[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("blog_posts")
    .select("*, author:blog_authors(*)")
    .in("status", [...publishedPosts])
    .order("published_at", { ascending: false })
    .limit(limit)
  return (data ?? []) as (BlogPost & { author?: BlogAuthor })[]
}

// ---------------------------------------------------------------------------
// Product detail routes
// ---------------------------------------------------------------------------

const PRODUCT_DETAIL_SELECT = `
  *,
  categories ( id, name, slug ),
  vendors ( id, store_name, slug )
`

export async function getProductById(id: string): Promise<Product | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_DETAIL_SELECT)
    .eq("id", id)
    .eq("is_active", true)
    .eq("is_deleted", false)
    .single()
  return (data as Product) ?? null
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const supabase = await createClient()
  const { data } = await supabase.from("categories").select("*").eq("id", id).eq("is_active", true).single()
  return (data as Category) ?? null
}

async function categoryWithDescendants(categoryId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data: rows } = await supabase
    .from("categories")
    .select("id, parent_id")
    .eq("is_active", true)
    .then(({ data }) => ({ data: data as { id: string; parent_id: string | null }[] }))
  const ids = new Set([categoryId])
  let changed = true
  while (changed) {
    changed = false
    for (const r of rows ?? []) {
      if (r.parent_id && ids.has(r.parent_id) && !ids.has(r.id)) {
        ids.add(r.id)
        changed = true
      }
    }
  }
  return [...ids]
}

export async function getCategoryProducts(categoryId: string): Promise<Product[]> {
  const ids = await categoryWithDescendants(categoryId)
  const supabase = await createClient()
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("category_id", ids)
    .eq("is_active", true)
    .eq("is_deleted", false)
    .eq("product_status", "published")
    .order("created_at", { ascending: false })
  return withRatings((data ?? []) as unknown as Product[])
}

export async function getRelatedProducts(categoryId: string, currentProductId: string, limit = 4): Promise<Product[]> {
  const ids = await categoryWithDescendants(categoryId)
  const supabase = await createClient()
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("category_id", ids)
    .eq("is_active", true)
    .eq("is_deleted", false)
    .eq("product_status", "published")
    .neq("id", currentProductId)
    .limit(limit)
  return withRatings((data ?? []) as unknown as Product[])
}

export async function searchProducts(params: ProductFilterParams): Promise<{
  products: Product[]
  total: number
  categoryNames: Record<string, string>
}> {
  const supabase = await createClient()
  const page = params.page ?? 1
  const limit = params.limit ?? 12
  const offset = (page - 1) * limit

  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT, { count: "exact" })
    .eq("is_active", true)
    .eq("is_deleted", false)
    .eq("product_status", "published")

  if (params.categoryIds && params.categoryIds.length > 0) {
    query = params.categoryIds.length === 1
      ? query.eq("category_id", params.categoryIds[0])
      : query.in("category_id", params.categoryIds)
  }

  // These characters are syntax inside a PostgREST or() filter.
  const term = params.search?.replace(/[,()"\\%*]/g, " ").trim().slice(0, 100)
  if (term) {
    query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%,sku.ilike.%${term}%`)
  }
  if (params.minPrice != null) query = query.gte("price", params.minPrice)
  if (params.maxPrice != null) query = query.lte("price", params.maxPrice)
  if (params.inStock) query = query.gt("stock_quantity", 0)
  if (params.featured) query = query.eq("is_featured", true)

  switch (params.sort) {
    case "price_asc":
      query = query.order("price", { ascending: true })
      break
    case "price_desc":
      query = query.order("price", { ascending: false })
      break
    case "name_asc":
      query = query.order("name", { ascending: true })
      break
    case "rating":
      query = query.order("avg_rating", { ascending: false })
      break
    case "popular":
      query = query.order("review_count", { ascending: false })
      break
    default:
      query = query.order("created_at", { ascending: false })
  }

  query = query.range(offset, offset + limit - 1)

  const { data, count } = await query

  const categoryNames: Record<string, string> = {}
  if (params.categoryIds && params.categoryIds.length > 0) {
    const { data: catData } = await supabase.from("categories").select("id, name").in("id", params.categoryIds)
    for (const c of catData ?? []) categoryNames[c.id] = c.name
  }

  return {
    products: await withRatings((data ?? []) as unknown as Product[]),
    total: count ?? 0,
    categoryNames,
  }
}

export async function getProductReviews(productId: string): Promise<(Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("reviews")
    .select("*, profiles ( full_name ), review_replies ( id )")
    .eq("product_id", productId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
  return (data ?? []) as unknown as (Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]
}

export async function getFeaturedReviews(limit = 6): Promise<(Review & { profiles: { full_name: string | null } | null; products?: { id: string; name: string } | null })[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("reviews")
    .select(`id, rating, comment, created_at, profiles ( full_name ), products ( id, name )`)
    .eq("is_hidden", false)
    .gte("rating", 4)
    .order("created_at", { ascending: false })
    .limit(limit)

  const unwrap = (v: unknown): { full_name: string | null } | null | undefined =>
    Array.isArray(v) ? (v[0] as { full_name: string | null } | undefined) ?? null : (v as { full_name: string | null } | null | undefined)

  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: r.id as string,
    rating: r.rating as number,
    comment: r.comment as string | null,
    created_at: r.created_at as string,
    profiles: unwrap(r.profiles),
    products: (unwrap(r.products) as unknown as { full_name: string | null }) ?? null,
  })) as unknown as (Review & { profiles: { full_name: string | null } | null; products?: { id: string; name: string } | null })[]
}

// ---------------------------------------------------------------------------
// Articles listing / detail (tech articles front-end)
// ---------------------------------------------------------------------------

const POST_SELECT = `*,
  author:blog_authors!blog_posts_author_id_fkey(name, slug, avatar_url, bio),
  categories:blog_post_categories!blog_post_categories_post_id_fkey(
    category:blog_categories!blog_post_categories_category_id_fkey(id, name, slug)
  )`

export async function getPosts(): Promise<(BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("blog_posts")
    .select(POST_SELECT)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })

  return ((data ?? []) as Record<string, unknown>[]).map((post) => ({
    ...post,
    author: Array.isArray(post.author) ? post.author[0] : post.author,
    categories: Array.isArray(post.categories)
      ? post.categories
          .map((c: Record<string, unknown>) => (Array.isArray(c.category) ? c.category[0] : c.category))
          .filter(Boolean)
      : [],
  })) as (BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })[]
}

export async function getPostBySlug(slug: string): Promise<(BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] }) | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("blog_posts")
    .select(POST_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .single()

  if (!data) return null
  const raw = data as Record<string, unknown>
  return {
    ...raw,
    author: Array.isArray(raw.author) ? raw.author[0] : raw.author,
    categories: Array.isArray(raw.categories)
      ? raw.categories
          .map((c: Record<string, unknown>) => (Array.isArray(c.category) ? c.category[0] : c.category))
          .filter(Boolean)
      : [],
  } as (BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })
}

export async function getPostCategories(): Promise<BlogCategory[]> {
  const supabase = await createClient()
  const { data } = await supabase.from("blog_categories").select("id, name, slug, description, meta_title, meta_description, sort_order, created_at, updated_at").order("sort_order")
  return (data ?? []) as BlogCategory[]
}

export async function getPostsByCategory(slug: string): Promise<{
  category: BlogCategory | null
  posts: (BlogPost & { author?: Pick<BlogAuthor, "name"> | null })[]
}> {
  const supabase = await createClient()
  const { data: category } = await supabase.from("blog_categories").select("*").eq("slug", slug).single()
  if (!category) return { category: null, posts: [] }

  const { data: postIds } = await supabase.from("blog_post_categories").select("post_id").eq("category_id", category.id)
  const idList = (postIds ?? []).map((r: { post_id: string }) => r.post_id)

  let posts: (BlogPost & { author?: Pick<BlogAuthor, "name"> | null })[] = []
  if (idList.length > 0) {
    const { data: raw } = await supabase
      .from("blog_posts")
      .select("id, title, slug, excerpt, cover_image, cover_alt, reading_time, published_at, author:blog_authors!blog_posts_author_id_fkey(name)")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .in("id", idList)
      .order("published_at", { ascending: false })

    posts = ((raw ?? []) as Record<string, unknown>[]).map((p) => ({
      ...p,
      author: Array.isArray(p.author) ? p.author[0] : p.author,
    })) as (BlogPost & { author?: Pick<BlogAuthor, "name"> | null })[]
  }

  return { category: category as BlogCategory, posts }
}