import type { Metadata } from "next"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ProductCard } from "@/components/ui/product-card"
import { createClient } from "@/lib/supabase/server"
import { SearchInput } from "@/components/search/search-input"
import type { Product } from "@/lib/types"
import Link from "next/link"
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
    title: q ? `Search: ${q} — Tech Accessories Nepal` : "Search — Tech Accessories Nepal",
    description: q ? `Search results for "${q}"` : "Search products and blog posts on Tech Accessories Nepal",
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const params = await searchParams
  const query = (params.q || "").trim()
  const supabase = await createClient()

  let products: Product[] = []
  let posts: { id: string; title: string; slug: string; excerpt: string | null; cover_image: string | null; published_at: string | null }[] = []

  if (query) {
    const { data: productData } = await supabase
      .from("products")
      .select("*")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,brand.ilike.%${query}%`)
      .eq("is_active", true)
      .limit(20)

    products = productData || []

    const { data: postData } = await supabase
      .from("blog_posts")
      .select("id, title, slug, excerpt, cover_image, published_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .or(`title.ilike.%${query}%,excerpt.ilike.%${query}%`)
      .order("published_at", { ascending: false })
      .limit(10)

    posts = postData || []
  }

  const totalResults = products.length + posts.length

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1" id="main-content">
        <section className="py-12 bg-background border-b border-border/50">
          <div className="container mx-auto px-4 max-w-5xl">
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
          <div className="container mx-auto px-4 max-w-5xl">
            {!query ? (
              <div className="max-w-md mx-auto text-center py-16">
                <div className="text-4xl mb-4">🔍</div>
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
                          href={`/blog/${post.slug}`}
                          className="flex gap-4 p-4 border border-border/50 rounded-xl hover:border-border transition-colors bg-card"
                        >
                          {post.cover_image && (
                            <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-muted">
                              <img
                                src={post.cover_image}
                                alt={post.title}
                                className="w-full h-full object-cover"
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
