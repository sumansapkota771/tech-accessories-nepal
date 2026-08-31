import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { BlogCard } from "@/components/blog/blog-card"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data: category } = await supabase
    .from("blog_categories")
    .select("name, meta_title, meta_description, description")
    .eq("slug", slug)
    .single()

  if (!category) return { title: "Category Not Found" }

  return {
    title: category.meta_title || `${category.name} â€” Tech Accessories Nepal Blog`,
    description: category.meta_description || category.description || undefined,
    alternates: { canonical: getCanonicalUrl(`/blog/category/${slug}`) },
  }
}

export default async function BlogCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: category } = await supabase
    .from("blog_categories")
    .select("*")
    .eq("slug", slug)
    .single()

  if (!category) notFound()

  const { data: postIds } = await supabase
    .from("blog_post_categories")
    .select("post_id")
    .eq("category_id", category.id)

  const postIdList = (postIds || []).map((r: { post_id: string }) => r.post_id)

  let posts: Record<string, unknown>[] = []
  if (postIdList.length > 0) {
    const { data: rawPosts } = await supabase
      .from("blog_posts")
      .select(`
        *,
        author:blog_authors!blog_posts_author_id_fkey(name, slug, avatar_url),
        categories:blog_post_categories!blog_post_categories_post_id_fkey(
          category:blog_categories!blog_post_categories_category_id_fkey(id, name, slug)
        )
      `)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .in("id", postIdList)
      .order("published_at", { ascending: false })

    posts = (rawPosts || []).map((post: Record<string, unknown>) => ({
      ...post,
      author: Array.isArray(post.author) ? post.author[0] : post.author,
      categories: Array.isArray(post.categories)
        ? post.categories.map((c: Record<string, unknown>) =>
            Array.isArray(c.category) ? c.category[0] : c.category
          ).filter(Boolean)
        : [],
    }))
  }

  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    { name: category.name, url: `/blog/category/${category.slug}` },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <JsonLdScript data={getBreadcrumbSchema(breadcrumbs)} />
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 max-w-7xl">
            <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
              <a href="/" className="hover:text-foreground transition-colors">Home</a>
              <span>/</span>
              <a href="/blog" className="hover:text-foreground transition-colors">Blog</a>
              <span>/</span>
              <span className="text-foreground">{category.name}</span>
            </nav>

            <div className="mb-12">
              <p className="section-label">Category</p>
              <h1 className="section-title">{category.name}</h1>
              {category.description && (
                <p className="text-muted-foreground mt-2 max-w-xl">{category.description}</p>
              )}
            </div>

            {posts.length === 0 ? (
              <div className="text-center py-24 border border-border/50 rounded-xl bg-muted/20">
                <p className="text-lg font-medium mb-2">No posts in this category yet</p>
                <p className="text-sm text-muted-foreground">
                  Check back soon for content in this category.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {posts.map((post) => (
                  <BlogCard key={post.id as string} post={post as never} />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
