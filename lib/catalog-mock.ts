import type {
  Product,
  Brand,
  SiteNavNode,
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
import {
  buildMockProducts,
  buildMockReviews,
  buildMockCategories,
  buildMockBrands,
  buildMockNav,
  buildMockHomepageSections,
  buildMockArticles,
  getMockBlogCategories,
  buildMockProjects,
} from "@/data/mock"

const reviews = () => buildMockReviews()
const products = () => buildMockProducts()
const categories = () => buildMockCategories()
const brands = () => buildMockBrands()
const articles = () => buildMockArticles()
const nav = () => buildMockNav()
const sections = () => buildMockHomepageSections()
const projects = () => buildMockProjects()

const pick = <T extends { id: string }>(pool: T[], ids: string[], limit: number): T[] => {
  const byId = new Map(pool.map((item) => [item.id, item]))
  return ids.map((id) => byId.get(id)).filter((p): p is T => Boolean(p)).slice(0, limit)
}

const orderBy = <T extends { id: string }>(pool: T[], rank: Map<string, number>, fallback: T[]) => {
  const byId = new Map(pool.map((p) => [p.id, p]))
  const ranked = [...rank.entries()]
    .map(([id, score]) => byId.get(id))
    .filter((p): p is T => Boolean(p))
    .sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0))
  return ranked.length > 0 ? ranked : fallback
}

const toSummary = (c: Category, count: number): CategorySummary => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description,
  image_url: c.image_url,
  is_maker: c.is_maker,
  maker_group: c.maker_group,
  product_count: count,
})

// ---------------------------------------------------------------------------

export async function getActiveProducts(): Promise<Product[]> {
  return products()
}

export async function getCategorySummaries(): Promise<CategorySummary[]> {
  const counts = new Map<string, number>()
  for (const p of products()) {
    if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1)
  }
  return categories()
    .filter((c) => c.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((c) => toSummary(c, counts.get(c.id) ?? 0))
}

export async function getBrandSummaries(): Promise<BrandSummary[]> {
  const counts = new Map<string, number>()
  for (const p of products()) {
    if (p.brand) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1)
  }
  return brands()
    .filter((b) => b.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      description: b.description,
      logo_url: b.logo_url,
      product_count: counts.get(b.name) ?? 0,
    }))
}

export async function getSiteNav(): Promise<SiteNavNode[]> {
  return nav()
}

export async function getHomepageData(): Promise<ResolvedHomepageSection[]> {
  const all = products()
  const cats = await getCategorySummaries()
  const brandList = await getBrandSummaries()
  const posts = articles()

  const postSummaries: PostSummary[] = posts
    .filter((p) => p.status === "published")
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .map((p) => ({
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

  const reviewRank = new Map<string, number>()
  for (const r of reviews()) reviewRank.set(r.product_id, (reviewRank.get(r.product_id) ?? 0) + 1)

  const soldRank = new Map<string, number>()
  for (const p of all) soldRank.set(p.id, p.review_count ?? 0)

  const featuredIds = new Set(all.filter((p) => p.is_featured).map((p) => p.id))
  const inStock = all.filter((p) => p.stock_quantity > 0)
  const fallbackOrder = featuredIds.size > 0 ? all.filter((p) => featuredIds.has(p.id)) : inStock.length > 0 ? inStock : all

  const deals = all.filter((p) => p.original_price != null && p.original_price > p.price)

  const activeCats = cats.filter((c) => !c.is_maker && c.product_count > 0)
  const topCategory = [...activeCats].sort((a, b) => b.product_count - a.product_count)[0]
  const usableBrands = brandList.filter((b) => b.product_count > 0)
  const topBrand = [...usableBrands].sort((a, b) => b.product_count - a.product_count)[0]
  const makerCats = cats.filter((c) => c.is_maker)

  const resolveProducts = (section: HomepageSection, source: Product[]): Product[] => {
    const manualIds = section.product_ids ?? []
    const excluded = new Set(section.excluded_product_ids ?? [])
    if (section.source === "manual" && manualIds.length > 0) {
      return pick(source, manualIds, Math.max(section.product_count, manualIds.length)).filter((p) => !excluded.has(p.id))
    }
    let base = source
    if (section.source === "hybrid" && manualIds.length > 0) {
      const picked = pick(source, manualIds, manualIds.length)
      const pickedIds = new Set(picked.map((p) => p.id))
      base = [...picked, ...source.filter((p) => !pickedIds.has(p.id))]
    }
    return base.filter((p) => !excluded.has(p.id)).slice(0, section.product_count)
  }

  const cta = {
    title: "Shop with confidence",
    description: "Authentic products, manufacturer warranty, and cash on delivery across all 77 districts.",
    cta_primary_text: "Browse products",
    cta_primary_url: "/products",
    cta_secondary_text: "Student & Maker",
    cta_secondary_url: "/student-maker",
    trust_points: ["Authentic products", "Cash on delivery", "1–4 day delivery in the Valley"],
  }

  const resolved: ResolvedHomepageSection[] = []

  for (const section of sections()) {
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
        entry.products = resolveProducts(section, orderBy(all, soldRank, fallbackOrder))
        break
      case "trending":
        entry.products = resolveProducts(section, orderBy(all, reviewRank, fallbackOrder))
        break
      case "deals":
        entry.products = resolveProducts(section, deals)
        break
      case "new_arrivals":
        entry.products = resolveProducts(section, all)
        break
      case "featured":
        entry.products = resolveProducts(section, fallbackOrder)
        break
      case "popular_category":
        if (!topCategory) break
        entry.category = topCategory
        entry.products = resolveProducts(section, all.filter((p) => p.category_id === topCategory.id))
        break
      case "popular_brand":
        if (!topBrand) break
        entry.brand = topBrand
        entry.products = resolveProducts(section, all.filter((p) => p.brand === topBrand.name))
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

// ---------------------------------------------------------------------------

export async function getBrandPage(brandSlug: string): Promise<{ brand: Brand; products: Product[] } | null> {
  const brandRow = brands().find((b) => b.slug === brandSlug && b.is_active)
  if (!brandRow) return null
  const filtered = products().filter((p) => p.brand && p.brand.toLowerCase() === brandRow.name.toLowerCase())
  return { brand: brandRow, products: filtered }
}

export async function getMakerProjects(): Promise<MakerProject[]> {
  return projects()
}

export async function getGuidesForProduct(productId: string): Promise<PostSummary[]> {
  const posts = articles()
    .filter((p) => p.status === "published" && (p.related_products ?? []).includes(productId))
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .map((p) => ({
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
  return posts
}

export async function getPublishedPosts(limit = 50): Promise<(BlogPost & { author?: BlogAuthor })[]> {
  return articles()
    .filter((p) => p.status === "published")
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .slice(0, limit) as (BlogPost & { author?: BlogAuthor })[]
}

// ---------------------------------------------------------------------------

export async function getProductById(id: string): Promise<Product | null> {
  return products().find((p) => p.id === id) ?? null
}

export async function getCategoryById(id: string): Promise<Category | null> {
  return categories().find((c) => c.id === id && c.is_active) ?? null
}

function categoryWithDescendants(categoryId: string): string[] {
  const ids = new Set([categoryId])
  let changed = true
  while (changed) {
    changed = false
    for (const c of categories()) {
      if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) {
        ids.add(c.id)
        changed = true
      }
    }
  }
  return [...ids]
}

export async function getCategoryProducts(categoryId: string): Promise<Product[]> {
  const ids = new Set(categoryWithDescendants(categoryId))
  return products()
    .filter((p) => p.category_id && ids.has(p.category_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function getRelatedProducts(categoryId: string, currentProductId: string, limit = 4): Promise<Product[]> {
  const ids = new Set(categoryWithDescendants(categoryId))
  return products()
    .filter((p) => p.category_id && ids.has(p.category_id) && p.id !== currentProductId)
    .slice(0, limit)
}

export async function searchProducts(params: ProductFilterParams): Promise<{
  products: Product[]
  total: number
  categoryNames: Record<string, string>
}> {
  const page = params.page ?? 1
  const limit = params.limit ?? 12
  const offset = (page - 1) * limit

  let list = products()

  if (params.categoryIds && params.categoryIds.length > 0) {
    const set = new Set(params.categoryIds)
    list = list.filter((p) => p.category_id && set.has(p.category_id))
  }
  if (params.search) {
    const term = params.search.trim().toLowerCase()
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.brand ?? "").toLowerCase().includes(term) ||
        (p.sku ?? "").toLowerCase().includes(term),
    )
  }
  if (params.minPrice != null) list = list.filter((p) => p.price >= params.minPrice!)
  if (params.maxPrice != null) list = list.filter((p) => p.price <= params.maxPrice!)
  if (params.inStock) list = list.filter((p) => p.stock_quantity > 0)
  if (params.featured) list = list.filter((p) => p.is_featured)

  switch (params.sort) {
    case "price_asc":
      list = [...list].sort((a, b) => a.price - b.price)
      break
    case "price_desc":
      list = [...list].sort((a, b) => b.price - a.price)
      break
    case "name_asc":
      list = [...list].sort((a, b) => a.name.localeCompare(b.name))
      break
    case "rating":
      list = [...list].sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0))
      break
    case "popular":
      list = [...list].sort((a, b) => (b.review_count ?? 0) - (a.review_count ?? 0))
      break
    default:
      list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))
  }

  const total = list.length
  const paged = list.slice(offset, offset + limit)

  const categoryNames: Record<string, string> = {}
  if (params.categoryIds) {
    for (const id of params.categoryIds) {
      const c = categories().find((cat) => cat.id === id)
      if (c) categoryNames[id] = c.name
    }
  }

  return { products: paged, total, categoryNames }
}

export async function getProductReviews(
  productId: string,
): Promise<(Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]> {
  return reviews()
    .filter((r) => r.product_id === productId && !r.is_hidden)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      ...r,
      profiles: r.profiles ? { full_name: r.profiles.full_name } : null,
      review_replies: (r.review_replies ?? []).map((rep) => ({ id: rep.id })),
    })) as unknown as (Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]
}

export async function getFeaturedReviews(limit = 6): Promise<(Review & { profiles: { full_name: string | null } | null; products?: { id: string; name: string } | null })[]> {
  const all = products()
  return reviews()
    .filter((r) => !r.is_hidden && r.rating >= 4)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((r) => {
      const prod = all.find((p) => p.id === r.product_id)
      return {
        ...r,
        profiles: r.profiles ? { full_name: r.profiles.full_name } : null,
        products: prod ? { id: prod.id, name: prod.name } : null,
      }
    }) as unknown as (Review & { profiles: { full_name: string | null } | null; products?: { id: string; name: string } | null })[]
}

// ---------------------------------------------------------------------------

export async function getPosts(): Promise<(BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })[]> {
  return articles()
    .filter((p) => p.status === "published" && (!p.published_at || p.published_at <= new Date().toISOString()))
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? "")) as (BlogPost & {
    author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null
    categories?: Pick<BlogCategory, "id" | "name" | "slug">[]
  })[]
}

export async function getPostBySlug(slug: string): Promise<(BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] }) | null> {
  const post = articles().find(
    (p) => p.slug === slug && p.status === "published" && (!p.published_at || p.published_at <= new Date().toISOString()),
  )
  if (!post) return null
  return post as (BlogPost & { author?: Pick<BlogAuthor, "name" | "slug" | "avatar_url" | "bio"> | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })
}

export async function getPostCategories(): Promise<BlogCategory[]> {
  return getMockBlogCategories()
}

export async function getPostsByCategory(slug: string): Promise<{
  category: BlogCategory | null
  posts: (BlogPost & { author?: Pick<BlogAuthor, "name"> | null })[]
}> {
  const category = getMockBlogCategories().find((c) => c.slug === slug) ?? null
  if (!category) return { category: null, posts: [] }
  const posts = articles()
    .filter(
      (p) =>
        p.status === "published" &&
        (p.categories ?? []).some((c) => c.id === category.id) &&
        (!p.published_at || p.published_at <= new Date().toISOString()),
    )
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? "")) as (BlogPost & {
    author?: Pick<BlogAuthor, "name"> | null
  })[]
  return { category, posts }
}