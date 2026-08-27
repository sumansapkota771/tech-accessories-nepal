import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"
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
        author:blog_authors ( name, avatar_url )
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

  return (
    <section className="py-14 lg:py-20 border-t">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-1.5">
              From the Blog
            </p>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Latest Articles</h2>
          </div>
          <Link
            href="/blog"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:flex items-center gap-1"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group flex flex-col rounded-lg border border-border bg-card overflow-hidden hover:shadow-md transition-shadow"
            >
              {post.cover_image && (
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <Image
                    src={post.cover_image}
                    alt={post.cover_alt || post.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              )}
              <div className="flex flex-col flex-1 p-5">
                <h3 className="text-base font-semibold leading-snug mb-2 group-hover:text-primary transition-colors">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">
                    {post.excerpt}
                  </p>
                )}
                <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground">
                  {post.author && (
                    <span className="font-medium">{post.author.name}</span>
                  )}
                  {post.published_at && (
                    <time dateTime={post.published_at}>
                      {format(new Date(post.published_at), "MMM d, yyyy")}
                    </time>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <Link
          href="/blog"
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors sm:hidden flex items-center gap-1 mt-6"
        >
          View all articles <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  )
}
