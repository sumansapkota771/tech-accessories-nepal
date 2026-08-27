import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight, BookOpen } from "lucide-react"
import { ScrollReveal } from "@/components/ui/scroll-reveal"
import type { BlogPost } from "@/lib/types"
import { format } from "date-fns"

export async function BlogSection() {
  let posts: BlogPost[] = []

  try {
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("blog_posts")
      .select(`
        id,
        title,
        slug,
        excerpt,
        cover_image,
        cover_alt,
        published_at,
        author:blog_authors ( name, avatar_url ),
        categories:blog_post_categories (
          blog_categories ( name )
        )
      `)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3)

    if (!error && data) {
      posts = data as unknown as BlogPost[]
    }
  } catch {
    // Supabase unavailable
  }

  if (posts.length === 0) return null

  const [featuredPost, ...otherPosts] = posts

  return (
    <section className="py-20 lg:py-28 bg-[var(--paper)]">
      <div className="shell">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--signal-ink)] mb-2">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Tech Journal &amp; Guides</span>
              </div>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                Latest Insights &amp; Buying Advice
              </h2>
            </div>
            <Link
              href="/blog"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
            >
              <span>Read all articles</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.5} />
            </Link>
          </div>
        </ScrollReveal>

        {/* Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Main Featured Article (Left 7 Cols) */}
          {featuredPost && (
            <ScrollReveal className="lg:col-span-7">
              <Link href={`/blog/${featuredPost.slug}`} className="group block space-y-5">
                <div className="relative aspect-[16/10] w-full rounded-sm overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)]">
                  <Image
                    src={featuredPost.cover_image || "/placeholder.svg?height=600&width=900"}
                    alt={featuredPost.cover_alt || featuredPost.title}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105"
                  />
                  <div className="absolute top-4 left-4 px-3 py-1 bg-[var(--paper)]/90 backdrop-blur-sm border border-[var(--rule)] rounded-sm text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Hardware Insight
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 t-meta text-[var(--ink-3)]">
                    {featuredPost.published_at && (
                      <span>{format(new Date(featuredPost.published_at), "MMM d, yyyy")}</span>
                    )}
                    {featuredPost.author?.name && (
                      <>
                        <span>·</span>
                        <span>By {featuredPost.author.name}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-2xl lg:text-3xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-tight">
                    {featuredPost.title}
                  </h3>

                  {featuredPost.excerpt && (
                    <p className="t-body text-[var(--ink-2)] text-base line-clamp-3 leading-relaxed">
                      {featuredPost.excerpt}
                    </p>
                  )}
                </div>
              </Link>
            </ScrollReveal>
          )}

          {/* Secondary Posts Rail (Right 5 Cols) */}
          <div className="lg:col-span-5 space-y-6 divide-y divide-[var(--rule)]">
            {otherPosts.map((post, idx) => (
              <ScrollReveal key={post.id} delay={(idx + 1) * 80} className={idx > 0 ? "pt-6" : ""}>
                <Link href={`/blog/${post.slug}`} className="group grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-4 relative aspect-square rounded-sm overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)]">
                    <Image
                      src={post.cover_image || "/placeholder.svg?height=200&width=200"}
                      alt={post.cover_alt || post.title}
                      fill
                      sizes="(min-width: 1024px) 15vw, 30vw"
                      className="object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-105"
                    />
                  </div>

                  <div className="col-span-8 space-y-1.5">
                    <span className="t-meta text-[var(--signal-ink)] font-semibold uppercase tracking-wider block">
                      Buying Guide
                    </span>
                    <h4 className="font-display text-base font-bold text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors line-clamp-2 leading-snug">
                      {post.title}
                    </h4>
                    {post.published_at && (
                      <p className="t-meta text-[var(--ink-3)]">
                        {format(new Date(post.published_at), "MMM d, yyyy")}
                      </p>
                    )}
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
