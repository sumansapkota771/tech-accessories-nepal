import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { ArticleRenderer } from "@/components/blog/article-renderer"
import { createClient } from "@/lib/supabase/server"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getArticleSchema, getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import type { BlogBlock } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data: post } = await supabase
    .from("blog_posts")
    .select("title, meta_title, meta_description, excerpt, cover_image")
    .eq("slug", slug)
    .eq("status", "published")
    .single()

  if (!post) return { title: "Post Not Found" }

  return {
    title: post.meta_title || `${post.title} â€” Tech Accessories Nepal`,
    description: post.meta_description || post.excerpt || undefined,
    openGraph: {
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.cover_image ? [post.cover_image] : undefined,
      type: "article",
    },
    alternates: { canonical: getCanonicalUrl(`/blog/${slug}`) },
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: rawPost } = await supabase
    .from("blog_posts")
    .select(`
      *,
      author:blog_authors!blog_posts_author_id_fkey(name, slug, avatar_url, bio),
      categories:blog_post_categories!blog_post_categories_post_id_fkey(
        category:blog_categories!blog_post_categories_category_id_fkey(id, name, slug)
      )
    `)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .single()

  if (!rawPost) notFound()

  const post = {
    ...rawPost,
    author: Array.isArray(rawPost.author) ? rawPost.author[0] : rawPost.author,
    categories: Array.isArray(rawPost.categories)
      ? rawPost.categories.map((c: Record<string, unknown>) =>
          Array.isArray(c.category) ? c.category[0] : c.category
        ).filter(Boolean)
      : [],
  }

  try {
    await supabase.rpc("increment_blog_views" as never, { post_id: post.id } as never)
  } catch {
    await supabase
      .from("blog_posts")
      .update({ view_count: (post.view_count || 0) + 1 })
      .eq("id", post.id)
  }

  const blocks = (post.content || []) as BlogBlock[]
  const wordCount = blocks.reduce((acc: number, b: BlogBlock) => {
    return acc + (b.content ? b.content.split(/\s+/).length : 0)
  }, 0)
  const readingTime = Math.max(1, Math.ceil(wordCount / 200))

  const { data: relatedPosts } = await supabase
    .from("blog_posts")
    .select("id, title, slug, cover_image, excerpt, published_at")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .neq("id", post.id)
    .order("published_at", { ascending: false })
    .limit(3)

  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    { name: post.title, url: `/blog/${post.slug}` },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <JsonLdScript data={getBreadcrumbSchema(breadcrumbs)} />
        <JsonLdScript
          data={getArticleSchema({
            title: post.title,
            description: post.excerpt || "",
            image: post.cover_image,
            datePublished: post.published_at,
            dateModified: post.updated_at || post.published_at,
            author: post.author?.name || "Tech Accessories Nepal",
            url: `/blog/${post.slug}`,
          })}
        />

        <article className="py-16 bg-background">
          <div className="container mx-auto px-4 max-w-4xl">
            <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
              <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
              <span>/</span>
              <Link href="/blog" className="hover:text-foreground transition-colors">Blog</Link>
              <span>/</span>
              <span className="text-foreground truncate">{post.title}</span>
            </nav>

            <header className="mb-12">
              {post.categories.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {post.categories.map((cat: { id: string; name: string; slug: string }) => (
                    <Link
                      key={cat.id}
                      href={`/blog/category/${cat.slug}`}
                      className="px-3 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight mb-6">
                {post.title}
              </h1>

              <div className="flex items-center gap-x-4 gap-y-2 text-sm text-muted-foreground flex-wrap">
                {post.author && (
                  <div className="flex items-center gap-2">
                    {post.author.avatar_url && (
                      <Image
                        src={post.author.avatar_url}
                        alt={post.author.name}
                        width={32}
                        height={32}
                        className="rounded-full object-cover"
                      />
                    )}
                    <span className="font-medium text-foreground">{post.author.name}</span>
                  </div>
                )}
                <time>{formatDistanceToNow(new Date(post.published_at), { addSuffix: true })}</time>
                <span>{readingTime} min read</span>
              </div>
            </header>

            {post.cover_image && (
              <div className="relative aspect-[2/1] rounded-xl overflow-hidden mb-12">
                <Image
                  src={post.cover_image}
                  alt={post.cover_alt || post.title}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            )}

            <div className="max-w-none">
              <ArticleRenderer blocks={blocks} />
            </div>
          </div>
        </article>

        {relatedPosts && relatedPosts.length > 0 && (
          <section className="py-16 bg-muted/30 border-t border-border/50">
            <div className="container mx-auto px-4 max-w-4xl">
              <h2 className="text-2xl font-bold mb-8">Continue Reading</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {relatedPosts.map((rp: Record<string, unknown>) => (
                  <Link
                    key={rp.id as string}
                    href={`/blog/${rp.slug}`}
                    className="group block bg-card border border-border/50 rounded-xl overflow-hidden hover:border-border transition-colors"
                  >
                    {typeof rp.cover_image === "string" && (
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <Image
                          src={rp.cover_image}
                          alt={typeof rp.title === "string" ? rp.title : ""}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="font-semibold line-clamp-2 group-hover:text-primary transition-colors mb-2">
                        {typeof rp.title === "string" ? rp.title : ""}
                      </h3>
                      {typeof rp.excerpt === "string" && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {rp.excerpt}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
