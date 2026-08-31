import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getWebSiteSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { getPosts, getPostCategories } from "@/lib/catalog"
import { formatDistanceToNow } from "date-fns"

export const metadata: Metadata = {
  title: "Tech Articles — Guides, Reviews & How-Tos | Tech Accessories Nepal",
  description:
    "Practical buying guides, audio comparisons and troubleshooting tips. Written by the Tech Accessories Nepal team and tied to real products in stock.",
  alternates: { canonical: getCanonicalUrl("/tech-articles") },
  openGraph: {
    title: "Tech Articles — Tech Accessories Nepal",
    description: "Practical buying guides and troubleshooting tips, written for Nepal.",
  },
}

export const revalidate = 300

export default async function TechArticlesPage() {
  const posts = await getPosts()
  const categories = await getPostCategories()

  const counts = new Map<string, number>()
  for (const post of posts) {
    for (const cat of post.categories ?? []) counts.set(cat.id, (counts.get(cat.id) ?? 0) + 1)
  }

  const featured = posts[0] ?? null
  const rest = posts.slice(1)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <JsonLdScript data={getWebSiteSchema()} />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Tech Articles" }]} />

          <div className="mt-6 mb-12 pb-8 border-b border-[var(--rule)] flex flex-col lg:flex-row lg:items-end gap-6 justify-between">
            <div>
              <p className="t-label text-[var(--signal-ink)] mb-2">From the journal</p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                Tech Articles
              </h1>
              <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl mt-2">
                Buying guides, audio comparisons and troubleshooting tips — written by the TAN team and tied to
                products actually in stock.
              </p>
            </div>
            {categories && categories.length > 0 && (
              <div className="flex flex-wrap gap-2 shrink-0">
                {categories.map((cat: { id: string; name: string; slug: string }) => (
                  <Link
                    key={cat.id}
                    href={`/tech-articles/category/${cat.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--rule)] rounded-full text-[0.8125rem] font-medium text-[var(--ink-2)] hover:border-[var(--signal)]/50 hover:text-[var(--signal-ink)] transition-colors"
                  >
                    {cat.name}
                    <span className="text-[var(--ink-3)] tabular-nums">{counts.get(cat.id) ?? 0}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {posts.length === 0 ? (
            <div className="rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-20 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">No articles yet</p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto">
                The journal is warming up. Check back soon for practical guides that help you buy better.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              {featured && (
                <Link
                  href={`/tech-articles/${featured.slug}`}
                  className="group lg:col-span-1 lg:row-span-2 flex flex-col border border-[var(--rule)] bg-[var(--paper-sunk)] overflow-hidden hover:border-[var(--signal)]/50 transition-colors"
                >
                  <div className="relative h-52 lg:h-80 overflow-hidden">
                    {featured.cover_image ? (
                      <Image
                        src={featured.cover_image}
                        alt={featured.cover_alt || featured.title}
                        fill
                        sizes="(min-width:1024px) 33vw, 100vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        priority
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-[var(--signal)]/25 to-[var(--secondary)]/25" />
                    )}
                  </div>
                  <div className="p-6 flex flex-col flex-1 gap-2.5">
                    {featured.categories?.[0] && (
                      <span className="t-label text-[var(--signal-ink)] uppercase tracking-widest">
                        {featured.categories[0].name}
                      </span>
                    )}
                    <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                      {featured.title}
                    </h2>
                    <p className="t-body text-[var(--ink-2)] line-clamp-3">{featured.excerpt}</p>
                    <p className="t-meta text-[var(--ink-3)] mt-auto pt-3">
                      Featured ·{featured.author?.name ? ` ${featured.author.name} ·` : ""}{" "}
                      {formatDistanceToNow(new Date(featured.published_at!), { addSuffix: true })} ·{" "}
                      {featured.reading_time} min read
                    </p>
                  </div>
                </Link>
              )}

              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/tech-articles/${post.slug}`}
                  className="group flex flex-col border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 gap-2.5 hover:border-[var(--signal)]/50 hover:shadow-md transition-all duration-300"
                >
                  {post.categories?.[0] && (
                    <span className="t-label text-[var(--signal-ink)] uppercase tracking-widest">
                      {post.categories[0].name}
                    </span>
                  )}
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                    {post.title}
                  </h2>
                  <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2">{post.excerpt}</p>
                  <p className="t-meta text-[var(--ink-3)] mt-auto pt-3">
                    {post.author?.name ? `${post.author.name} · ` : ""}
                    {formatDistanceToNow(new Date(post.published_at!), { addSuffix: true })} · {post.reading_time}{" "}
                    min read
                  </p>
                </Link>
              ))}
            </div>
          )}

          {(categories ?? []).length > 3 && (
            <div className="mt-12 pt-8 border-t border-[var(--rule)] flex flex-wrap gap-x-8 gap-y-3">
              {(categories ?? []).map((cat: { id: string; slug: string; name: string }) => (
                <Link
                  key={cat.id}
                  href={`/tech-articles/category/${cat.slug}`}
                  className="t-label text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}