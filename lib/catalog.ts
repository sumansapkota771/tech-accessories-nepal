import type {
  Product,
  SiteNavNode,
  HomepageSection,
  Review,
  Category,
  Brand,
  MakerProject,
  BlogPost,
  BlogAuthor,
  BlogCategory,
} from "@/lib/types"
import { IS_MOCK } from "@/lib/data-source"
import * as mock from "./catalog-mock"
import * as db from "./catalog-db"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CategorySummary {
  id: string
  name: string
  slug: string | null
  description: string | null
  image_url: string | null
  is_maker: boolean
  maker_group: string | null
  product_count: number
}

export interface BrandSummary {
  id: string
  name: string
  slug: string
  description: string | null
  logo_url: string | null
  product_count: number
}

export interface OutputPostAuthor {
  name: string
  slug: string
  avatar_url: string | null
  bio: string | null
}

export interface ProductFilterParams {
  search?: string
  categoryIds?: string[]
  minPrice?: number | null
  maxPrice?: number | null
  inStock?: boolean
  featured?: boolean
  sort?: "newest" | "price_asc" | "price_desc" | "name_asc" | "rating" | "popular"
  page?: number
  limit?: number
}

export interface ProductSearchResult {
  products: Product[]
  total: number
  categoryNames: Record<string, string>
}

export interface ResolvedHomepageSection {
  section: HomepageSection
  products?: Product[]
  categories?: CategorySummary[]
  category?: CategorySummary
  brand?: BrandSummary
  posts?: PostSummary[]
  makerCategories?: CategorySummary[]
  cta?: {
    title: string | null
    description: string | null
    cta_primary_text: string | null
    cta_primary_url: string | null
    cta_secondary_text: string | null
    cta_secondary_url: string | null
    trust_points: string[] | null
  }
}

export interface PostSummary {
  id: string
  title: string
  slug: string
  excerpt: string | null
  cover_image: string | null
  cover_alt: string | null
  reading_time: number
  published_at: string | null
  author_name: string | null
}

export type FeaturedReview = Review & {
  profiles: { full_name: string | null } | null
  products?: { id: string; name: string } | null
}

// ---------------------------------------------------------------------------
// Shared helpers (source-agnostic)
// ---------------------------------------------------------------------------

const pick = <T extends { id: string }>(pool: T[], ids: string[], limit: number): T[] => {
  const byId = new Map(pool.map((item) => [item.id, item]))
  return ids.map((id) => byId.get(id)).filter((p): p is T => Boolean(p)).slice(0, limit)
}

export function pickProducts<T extends { id: string }>(pool: T[], ids: string[], limit = 8): T[] {
  return pick(pool, ids, limit)
}

export const FALLBACK_NAV: SiteNavNode[] = [
  { id: "shop", label: "Shop", type: "link", href: "/products", badge: null, opensInNewTab: false, children: [] },
  { id: "categories", label: "Categories", type: "link", href: "/categories", badge: null, opensInNewTab: false, children: [] },
  { id: "new", label: "New", type: "link", href: "/products?sort=newest", badge: null, opensInNewTab: false, children: [] },
  { id: "journal", label: "Journal", type: "link", href: "/tech-articles", badge: null, opensInNewTab: false, children: [] },
]

const impl = IS_MOCK ? mock : db

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export async function getActiveProducts(): Promise<Product[]> {
  return impl.getActiveProducts()
}

export async function getProductById(id: string): Promise<Product | null> {
  return impl.getProductById(id)
}

export async function getCategoryById(id: string): Promise<Category | null> {
  return impl.getCategoryById(id)
}

export async function getCategoryProducts(categoryId: string): Promise<Product[]> {
  return impl.getCategoryProducts(categoryId)
}

export async function getRelatedProducts(categoryId: string, currentProductId: string, limit = 4): Promise<Product[]> {
  return impl.getRelatedProducts(categoryId, currentProductId, limit)
}

export async function searchProducts(params: ProductFilterParams): Promise<ProductSearchResult> {
  return impl.searchProducts(params)
}

export async function getProductReviews(
  productId: string,
): Promise<(Review & { profiles: { full_name: string | null } | null; review_replies?: { id: string }[] })[]> {
  return impl.getProductReviews(productId)
}

export async function getFeaturedReviews(limit = 6): Promise<FeaturedReview[]> {
  return impl.getFeaturedReviews(limit)
}

// ---------------------------------------------------------------------------
// Summaries
// ---------------------------------------------------------------------------

export async function getCategorySummaries(): Promise<CategorySummary[]> {
  return impl.getCategorySummaries()
}

export async function getBrandSummaries(): Promise<BrandSummary[]> {
  return impl.getBrandSummaries()
}

// ---------------------------------------------------------------------------
// Navigation + homepage
// ---------------------------------------------------------------------------

export async function getSiteNav(): Promise<SiteNavNode[]> {
  return impl.getSiteNav()
}

export async function getHomepageData(): Promise<ResolvedHomepageSection[]> {
  return impl.getHomepageData()
}

// ---------------------------------------------------------------------------
// Brands + maker routes
// ---------------------------------------------------------------------------

export async function getBrandPage(brandSlug: string): Promise<{ brand: Brand; products: Product[] } | null> {
  return impl.getBrandPage(brandSlug)
}

export async function getMakerProjects(): Promise<MakerProject[]> {
  return impl.getMakerProjects()
}

// ---------------------------------------------------------------------------
// Articles / guides
// ---------------------------------------------------------------------------

export async function getGuidesForProduct(productId: string): Promise<PostSummary[]> {
  return impl.getGuidesForProduct(productId)
}

export async function getPublishedPosts(limit = 50): Promise<(BlogPost & { author?: BlogAuthor })[]> {
  return impl.getPublishedPosts(limit)
}

export async function getPosts(): Promise<(BlogPost & { author?: OutputPostAuthor | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] })[]> {
  return impl.getPosts()
}

export async function getPostBySlug(
  slug: string,
): Promise<(BlogPost & { author?: OutputPostAuthor | null; categories?: Pick<BlogCategory, "id" | "name" | "slug">[] }) | null> {
  return impl.getPostBySlug(slug)
}

export async function getPostCategories(): Promise<BlogCategory[]> {
  return impl.getPostCategories()
}

export async function getPostsByCategory(
  slug: string,
): Promise<{ category: BlogCategory | null; posts: (BlogPost & { author?: Pick<BlogAuthor, "name"> | null })[] }> {
  return impl.getPostsByCategory(slug)
}