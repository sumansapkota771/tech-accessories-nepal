import { Search } from "lucide-react"
import type { Metadata } from "next"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { ProductCard } from "@/components/ui/product-card"
import { searchProducts, getPosts } from "@/lib/catalog"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { SearchInput } from "@/components/search/search-input"
import type { Product } from "@/lib/types"
import Link from "next/link"
import Image from "next/image"
import { formatDistanceToNow } from "date-fns"

export const revalidate = 0

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}): Promise<Metadata> {
  const params = await searchParams
  const q = params.q || ""
  return {
    title: q ? `Search: ${q}` : "Search",
    description: q ? `Search results for "${q}"` : "Search products and blog posts on Tech Accessories Nepal",
    alternates: { canonical: getCanonicalUrl("/search") },
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const params = await searchParams
  const query = (params.q || "").trim()

  let products: Product[] = []
  let posts: { id: string; title: string; slug: string; excerpt: string | null; cover_image: string | null; published_at: string | null }[] = []

  if (query) {
    products = (await searchProducts({ search: query, limit: 20 })).products

    const term = query.toLowerCase()
    posts = (await getPosts())
      .filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          (p.excerpt ?? "").toLowerCase().includes(term) ||
          (p.content ? JSON.stringify(p.content).toLowerCase().includes(term) : false),
      )
      .slice(0, 10)
      .map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        cover_image: p.cover_image,
        published_at: p.published_at,
      }))
  }

  const totalResults = products.length + posts.length

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1" id="main-content">
        <section className="py-12 bg-background border-b border-border/50">
          <div className="mx-auto w-full px-4 max-w-5xl">
            <h1 className="text-3xl font-bold mb-2">
              {query ? `Results for "${query}"` : "Search"}
            </h1>
            {query && (
              <p className="text-muted-foreground" aria-live="polite">
                {totalResults} {totalResults === 1 ? "result" : "results"} found
              </p>
            )}
          </div>
        </section>

        <section className="py-12">
          <div className="mx-auto w-full px-4 max-w-5xl">
            {!query ? (
              <div className="max-w-md mx-auto text-center py-16">
                <Search className="h-10 w-10 mx-auto mb-4 text-muted-foreground" aria-hidden="true" />
                <p className="text-lg font-medium mb-2">What are you looking for?</p>
                <p className="text-sm text-muted-foreground mb-6">
                  Search for products, brands, or blog posts
                </p>
                <SearchInput defaultValue="" />
              </div>
            ) : totalResults === 0 ? (
              <div className="text-center py-16" role="status" aria-label="No results found">
                <p className="text-lg font-medium mb-2">No results found</p>
                <p className="text-sm text-muted-foreground">
                  Try a different search term or browse our categories
                </p>
              </div>
            ) : (
              <div className="space-y-12">
                {products.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-6">Products</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </div>
                )}

                {posts.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-6">Blog Posts</h2>
                    <div className="space-y-4">
                      {posts.map((post) => (
                        <Link
                          key={post.id}
                          href={`/tech-articles/${post.slug}`}
                          className="flex gap-4 p-4 border border-border/50 rounded-xl hover:border-border transition-colors bg-card"
                        >
                          {post.cover_image && (
                            <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-muted">
                              <Image
                                src={post.cover_image}
                                alt={post.title}
                                fill
                                sizes="80px"
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="font-semibold line-clamp-1">{post.title}</h3>
                            {post.excerpt && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {post.excerpt}
                              </p>
                            )}
                            {post.published_at && (
                              <time className="text-xs text-muted-foreground mt-2 block">
                                {formatDistanceToNow(new Date(post.published_at), { addSuffix: true })}
                              </time>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
