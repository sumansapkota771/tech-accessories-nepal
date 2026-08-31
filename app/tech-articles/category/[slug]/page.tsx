import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { getPostsByCategory } from "@/lib/catalog"
import type { BlogPost } from "@/lib/types"

interface TechArticleCategoryProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: TechArticleCategoryProps): Promise<Metadata> {
  const { slug } = await params
  const { category } = await getPostsByCategory(slug)

  if (!category) return { title: "Category Not Found" }

  return {
    title: category.meta_title || `${category.name} — Tech Articles | Tech Accessories Nepal`,
    description: category.meta_description || category.description || undefined,
    alternates: { canonical: getCanonicalUrl(`/tech-articles/category/${slug}`) },
  }
}

export const revalidate = 300

export default async function TechArticleCategoryPage({ params }: TechArticleCategoryProps) {
  const { slug } = await params
  const { category, posts } = await getPostsByCategory(slug)

  if (!category) notFound()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <JsonLdScript
        data={getBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Tech Articles", url: "/tech-articles" },
          { name: category.name, url: `/tech-articles/category/${category.slug}` },
        ])}
      />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Tech Articles", href: "/tech-articles" },
              { label: category.name },
            ]}
          />

          <div className="mt-6 mb-12 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Collection</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-2">
              {category.name}
            </h1>
            {category.description && (
              <p className="t-body text-base lg:text-lg text-[var(--ink-2)] max-w-2xl">{category.description}</p>
            )}
          </div>

          {posts.length === 0 ? (
            <div className="rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-20 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">Nothing here yet</p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto">
                We&apos;re writing for this collection. Check back soon.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/tech-articles/${post.slug}`}
                  className="group flex flex-col gap-2.5 border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 hover:border-[var(--signal)]/50 hover:shadow-md transition-all duration-300"
                >
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                    {post.title}
                  </h2>
                  <p className="t-body text-sm text-[var(--ink-2)] line-clamp-3">{post.excerpt}</p>
                  <p className="t-meta text-[var(--ink-3)] mt-auto pt-3">
                    {post.author?.name ? `${post.author.name} · ` : ""}
                    {post.reading_time} min read
                  </p>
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