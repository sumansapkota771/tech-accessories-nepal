import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Image from "next/image"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { ArticleRenderer } from "@/components/blog/article-renderer"
import { ProductCard } from "@/components/ui/product-card"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getArticleSchema, getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { getActiveProducts, pickProducts, getPostBySlug, getPosts } from "@/lib/catalog"
import { IS_MOCK } from "@/lib/data-source"
import type { BlogBlock, BlogPost } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

interface TechArticleProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: TechArticleProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)

  if (!post) return { title: "Article Not Found" }

  return {
    title: post.meta_title || `${post.title} — Tech Accessories Nepal`,
    description: post.meta_description || post.excerpt || undefined,
    openGraph: {
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.og_image || post.cover_image ? [post.og_image || post.cover_image as string] : undefined,
      type: "article",
    },
    alternates: { canonical: getCanonicalUrl(`/tech-articles/${slug}`) },
  }
}

export const revalidate = 300

export default async function TechArticlePage({ params }: TechArticleProps) {
  const { slug } = await params
  const post = await getPostBySlug(slug)

  if (!post) notFound()

  if (!IS_MOCK) {
    try {
      const { createClient } = await import("@/lib/supabase/server")
      const supabase = await createClient()
      try {
        await supabase.rpc("increment_blog_views" as never, { post_id: post.id } as never)
      } catch {
        await supabase.from("blog_posts").update({ view_count: (post.view_count || 0) + 1 }).eq("id", post.id)
      }
    } catch {
      // non-fatal
    }
  }

  const blocks = (post.content || []) as BlogBlock[]
  const wordCount = blocks.reduce((acc: number, b: BlogBlock) => {
    return acc + (b.content ? b.content.split(/\s+/).length : 0)
  }, 0)
  const readingTime = Math.max(1, Math.ceil(wordCount / 200))

  const related = (await getPosts()).filter((p) => p.id !== post.id).slice(0, 3)

  // Products linked in the article — rendered as a shoppable strip.
  const linkedIds = (Array.isArray(post.related_products) ? post.related_products : []) as string[]
  let linkedProducts: Awaited<ReturnType<typeof getActiveProducts>> = []
  if (linkedIds.length > 0) {
    const all = await getActiveProducts()
    linkedProducts = pickProducts(all, linkedIds, 4)
  }

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Tech Articles", href: "/tech-articles" },
    { label: post.title },
  ]

  const schemaBreadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Tech Articles", url: "/tech-articles" },
    { name: post.title, url: `/tech-articles/${post.slug}` },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <JsonLdScript data={getBreadcrumbSchema(schemaBreadcrumbs)} />
      <JsonLdScript
        data={getArticleSchema({
          title: post.title,
          description: post.excerpt || "",
          image: post.cover_image || undefined,
          datePublished: post.published_at || new Date().toISOString(),
          dateModified: post.updated_at || post.published_at || new Date().toISOString(),
          author: post.author?.name || "Tech Accessories Nepal",
          url: `/tech-articles/${post.slug}`,
        })}
      />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={breadcrumbs} />

          <article className="max-w-3xl mx-auto">
            <header className="mt-10 mb-10">
              {(post.categories ?? []).length > 0 && (
                <div className="flex flex-wrap gap-2 mb-5">
                  {(post.categories ?? []).map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/tech-articles/category/${cat.slug}`}
                      className="t-label px-2.5 py-1 bg-[var(--signal-wash)] text-[var(--signal-ink)] hover:bg-[var(--signal)]/20 transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] leading-[1.05] mb-6">
                {post.title}
              </h1>

              <div className="flex items-center flex-wrap gap-x-5 gap-y-2 t-meta text-[var(--ink-3)]">
                {post.author && <span className="font-medium text-[var(--ink-2)]">{post.author.name}</span>}
                <time>{formatDistanceToNow(new Date(post.published_at!), { addSuffix: true })}</time>
                <span>{readingTime} min read</span>
              </div>
            </header>

            {post.cover_image && (
              <div className="relative aspect-[2/1] overflow-hidden mb-12">
                <Image src={post.cover_image} alt={post.cover_alt || post.title} fill className="object-cover" priority />
              </div>
            )}

            <div className="max-w-none">
              <ArticleRenderer blocks={blocks} />
            </div>
          </article>

          {linkedProducts.length > 0 && (
            <section className="mt-16 pt-10 border-t border-[var(--rule)]">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="t-label text-[var(--signal-ink)] uppercase tracking-widest mb-1">In this guide</p>
                  <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink)]">
                    Gear mentioned in this article
                  </h2>
                </div>
                <Link href="/products" className="t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0">
                  Shop all
                </Link>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-4">
                {linkedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} className="h-full" />
                ))}
              </div>
            </section>
          )}

          {related && related.length > 0 && (
            <section className="mt-16 pt-10 border-t border-[var(--rule)]">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] mb-8">Keep reading</h2>
              <div className="grid gap-6 sm:grid-cols-3">
                {related.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`/tech-articles/${rp.slug}`}
                    className="group flex flex-col gap-2 border border-[var(--rule)] bg-[var(--paper-sunk)] p-5 hover:border-[var(--signal)]/50 transition-colors"
                  >
                    <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                      {rp.title}
                    </h3>
                    {rp.excerpt && (
                      <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2">{rp.excerpt}</p>
                    )}
                    <span className="mt-auto pt-2 t-label text-[var(--signal-ink)]">Read article</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}