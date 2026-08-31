import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Clock3 } from "lucide-react"
import type { PostSummary } from "@/lib/catalog"

export function ArticlesBand({ posts }: { posts: PostSummary[] }) {
  if (!posts || posts.length === 0) return null

  const [lead, ...rest] = posts

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper)]">
      <div className="shell band">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="t-label text-[var(--signal-ink)] uppercase tracking-widest mb-2">From the journal</p>
            <h2 className="t-heading text-[var(--ink)]">Tech articles</h2>
          </div>
          <Link
            href="/tech-articles"
            className="group inline-flex items-center gap-1.5 t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
          >
            All articles
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {lead && (
            <Link
              href={`/tech-articles/${lead.slug}`}
              className="group relative overflow-hidden bg-[var(--paper-sunk)] border border-[var(--rule)] lg:col-span-1 lg:row-span-2 min-h-[16rem]"
            >
              <div className="relative h-48 lg:h-3/5 overflow-hidden">
                {lead.cover_image ? (
                  <Image
                    src={lead.cover_image}
                    alt={lead.cover_alt || lead.title}
                    fill
                    sizes="(min-width:1024px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[var(--signal)]/20 to-[var(--secondary)]/20" />
                )}
              </div>
              <div className="p-5 space-y-2.5">
                <p className="t-meta text-[var(--ink-3)]">
                  {lead.author_name ? `${lead.author_name} · ` : ""}Guide
                </p>
                <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                  {lead.title}
                </h3>
                <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2">{lead.excerpt}</p>
              </div>
            </Link>
          )}

          {rest.slice(0, 2).map((post) => (
            <Link
              key={post.id}
              href={`/tech-articles/${post.slug}`}
              className="group flex flex-col gap-3 border border-[var(--rule)] bg-[var(--paper-sunk)] p-5"
            >
              <p className="t-meta text-[var(--ink-3)]">
                {post.author_name ? `${post.author_name} · ` : ""}
                {post.reading_time} min read
              </p>
              <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors leading-snug">
                {post.title}
              </h3>
              <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2">{post.excerpt}</p>
              <span className="mt-auto inline-flex items-center gap-2 t-label text-[var(--signal-ink)]">
                Read article <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={2} />
              </span>
            </Link>
          ))}

          {rest.length > 0 && (
            <Link
              href="/tech-articles"
              className="flex items-center justify-between gap-4 border border-dashed border-[var(--rule-strong)] px-6 py-8 group"
            >
              <span className="font-display text-lg font-bold text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors">
                Browse the full journal
              </span>
              <ArrowRight className="h-6 w-6 text-[var(--ink-3)] transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}