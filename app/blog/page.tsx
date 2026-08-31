import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { BlogCard } from "@/components/blog/blog-card"
import { BlogSidebar } from "@/components/blog/blog-sidebar"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getWebSiteSchema, JsonLdScript } from "@/lib/seo/structured-data"
import type { BlogPost } from "@/lib/types"

export const revalidate = 300

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

export const metadata: Metadata = {
  title: "Blog â€” Tech Accessories Nepal",
  description: "Expert guides, product reviews, and tech insights for Nepal. Tips on laptops, phones, accessories, and more.",
  alternates: { canonical: getCanonicalUrl("/blog") },
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams
  const currentPage = Math.max(1, Number(params.page) || 1)
  const categorySlug = params.category || null
  const pageSize = 9

  let query = supabase
    .from("blog_posts")
    .select(`
      *,
      author:blog_authors!blog_posts_author_id_fkey(name, slug, avatar_url),
      categories:blog_post_categories!blog_post_categories_post_id_fkey(
        category:blog_categories!blog_post_categories_category_id_fkey(id, name, slug)
      )
    `, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })

  if (categorySlug) {
    const { data: cat } = await supabase
      .from("blog_categories")
      .select("id")
      .eq("slug", categorySlug)
      .single()
    if (cat) {
      const { data: postIds } = await supabase
        .from("blog_post_categories")
        .select("post_id")
        .eq("category_id", cat.id)
      if (postIds && postIds.length > 0) {
        query = query.in("id", postIds.map((r: { post_id: string }) => r.post_id))
      }
    }
  }

  const { data: rawPosts, count } = await query
    .range((currentPage - 1) * pageSize, currentPage * pageSize - 1)

  const posts = ((rawPosts || []) as Record<string, unknown>[]).map((post) => ({
    ...post,
    author: Array.isArray(post.author) ? post.author[0] : post.author,
    categories: Array.isArray(post.categories)
      ? post.categories.map((c: Record<string, unknown>) =>
          Array.isArray(c.category) ? c.category[0] : c.category
        ).filter(Boolean)
      : [],
  })) as (BlogPost & { author?: { name: string; slug: string; avatar_url?: string } | null; categories?: { id: string; name: string; slug: string }[] })[]

  const totalPages = Math.ceil((count || 0) / pageSize)

  const { data: categories } = await supabase
    .from("blog_categories")
    .select("*")
    .order("sort_order")

  const featuredPost = posts[0] || null
  const remainingPosts = posts.slice(1)

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <JsonLdScript data={getWebSiteSchema()} />
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="mb-12">
              <p className="section-label">Blog</p>
              <h1 className="section-title">Expert Tech Insights</h1>
              <p className="text-muted-foreground mt-2 max-w-xl">
                Guides, reviews, and tips to help you get the most from your technology.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div className="lg:col-span-1 order-2 lg:order-1">
                <BlogSidebar
                  categories={(categories || []) as { id: string; name: string; slug: string; _count?: number }[]}
                  currentSlug={categorySlug || undefined}
                />
              </div>
              <div className="lg:col-span-3 order-1 lg:order-2">
                {posts.length === 0 ? (
                  <div className="text-center py-24 border border-border/50 rounded-xl bg-muted/20">
                    <p className="text-lg font-medium mb-2">No posts published yet</p>
                    <p className="text-sm text-muted-foreground">
                      Check back soon for expert guides and product reviews.
                    </p>
                  </div>
                ) : (
                  <>
                    {featuredPost && (
                      <div className="mb-8">
                        <BlogCard post={featuredPost} featured />
                      </div>
                    )}
                    {remainingPosts.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {remainingPosts.map((post) => (
                          <BlogCard key={post.id} post={post} />
                        ))}
                      </div>
                    )}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-center gap-2 mt-12">
                        {currentPage > 1 && (
                          <Link
                            href={`/blog?page=${currentPage - 1}${categorySlug ? `&category=${categorySlug}` : ""}`}
                            className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
                          >
                            Previous
                          </Link>
                        )}
                        <span className="px-4 py-2 text-sm text-muted-foreground">
                          Page {currentPage} of {totalPages}
                        </span>
                        {currentPage < totalPages && (
                          <Link
                            href={`/blog?page=${currentPage + 1}${categorySlug ? `&category=${categorySlug}` : ""}`}
                            className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
                          >
                            Next
                          </Link>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
