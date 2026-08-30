import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight } from "lucide-react"
import type { BlogPost } from "@/lib/types"
import { format } from "date-fns"

const CATEGORY_TAG_COLORS: Record<string, { bg: string; text: string }> = {
  "Buying Guide": { bg: "bg-purple-500/10 text-purple-600 dark:text-purple-400 dark:bg-purple-500/20", text: "" },
  "Hardware Insight": { bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 dark:bg-blue-500/20", text: "" },
  "Tech Advice": { bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 dark:bg-emerald-500/20", text: "" },
}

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
    <section className="border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block px-2.5 py-1 text-[0.6875rem] font-bold text-[var(--signal-ink)] uppercase tracking-[0.15em] bg-[var(--signal-wash)] rounded-sm border border-[var(--signal)]/20 mb-3">
              Tech Journal
            </span>
            <h2 className="t-heading text-[var(--ink)]">Buying guides &amp; tech insights</h2>
          </div>
          <Link
            href="/blog"
            className="group inline-flex items-center gap-1.5 t-label text-[var(--signal-ink)] hover:text-[var(--signal)] transition-colors shrink-0 font-semibold"
          >
            Read all articles
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
          </Link>
        </div>

        {/* Editorial Layout with Thin Border Cards & Distinct Color Hierarchy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Main Featured Article (Left 7 Cols) */}
          {featuredPost && (
            <div className="lg:col-span-7">
              <Link
                href={`/blog/${featuredPost.slug}`}
                className="group block p-4 sm:p-5 bg-transparent border border-[var(--rule)] rounded-sm hover:border-[var(--signal)]/40 hover:shadow-sm transition-all duration-300 space-y-4"
              >
                <div className="relative aspect-[16/10] w-full rounded-sm overflow-hidden bg-transparent">
                  <Image
                    src={featuredPost.cover_image || "/placeholder.svg?height=600&width=900"}
                    alt={featuredPost.cover_alt || featuredPost.title}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-blue-500/90 text-white backdrop-blur-sm rounded-sm text-[0.6875rem] font-bold uppercase tracking-wider shadow-sm">
                    Featured Guide
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 t-meta text-[var(--ink-3)] text-xs">
                    {featuredPost.published_at && (
                      <span>{format(new Date(featuredPost.published_at), "MMM d, yyyy")}</span>
                    )}
                    {featuredPost.author?.name && (
                      <>
                        <span>&bull;</span>
                        <span className="font-medium text-[var(--ink-2)]">By {featuredPost.author.name}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-tight">
                    {featuredPost.title}
                  </h3>

                  {featuredPost.excerpt && (
                    <p className="text-[var(--ink-2)] text-sm line-clamp-2 leading-relaxed">
                      {featuredPost.excerpt}
                    </p>
                  )}
                </div>
              </Link>
            </div>
          )}

          {/* Secondary Posts Rail (Right 5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            {otherPosts.map((post, idx) => (
              <div key={post.id}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group grid grid-cols-12 gap-3.5 p-3.5 sm:p-4 bg-transparent border border-[var(--rule)] rounded-sm hover:border-[var(--signal)]/40 hover:shadow-sm transition-all duration-300 items-center"
                >
                  <div className="col-span-4 relative aspect-square rounded-sm overflow-hidden bg-transparent">
                    <Image
                      src={post.cover_image || "/placeholder.svg?height=200&width=200"}
                      alt={post.cover_alt || post.title}
                      fill
                      sizes="(min-width: 1024px) 15vw, 30vw"
                      className="object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-105"
                    />
                  </div>

                  <div className="col-span-8 space-y-1.5">
                    <span className={`text-[0.625rem] font-bold uppercase tracking-wider inline-block px-2 py-0.5 rounded-sm ${idx % 2 === 0 ? "bg-purple-500/10 text-purple-600 dark:text-purple-400" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"}`}>
                      {idx % 2 === 0 ? "Buying Guide" : "Hardware Review"}
                    </span>
                    <h4 className="font-display text-sm sm:text-base font-bold text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors line-clamp-2 leading-snug">
                      {post.title}
                    </h4>
                    {post.published_at && (
                      <p className="text-[0.6875rem] text-[var(--ink-3)]">
                        {format(new Date(post.published_at), "MMM d, yyyy")}
                      </p>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
