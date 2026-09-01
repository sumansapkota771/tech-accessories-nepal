import Link from "next/link"
import Image from "next/image"
import type { BlogPost } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"

const ARTICLES_BASE = "/tech-articles"

interface BlogCardProps {
  post: BlogPost & {
    author?: { name: string; slug: string; avatar_url?: string } | null
    categories?: { id: string; name: string; slug: string }[]
  }
  featured?: boolean
}

export function BlogCard({ post, featured }: BlogCardProps) {
  const categoryName = post.categories?.[0]?.name
  const categorySlug = post.categories?.[0]?.slug

  if (featured) {
    return (
      <Link href={`${ARTICLES_BASE}/${post.slug}`} className="group block">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border border-border/50 rounded-xl overflow-hidden bg-card hover:border-border transition-colors">
          {post.cover_image && (
            <div className="relative aspect-[16/10] md:aspect-auto md:h-full overflow-hidden">
              <Image
                src={post.cover_image}
                alt={post.cover_alt || post.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                priority
              />
            </div>
          )}
          <div className="p-6 sm:p-8 flex flex-col justify-center">
            {categoryName && (
              <span className="text-xs font-medium text-primary mb-3">{categoryName}</span>
            )}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3 group-hover:text-primary transition-colors">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="text-muted-foreground line-clamp-3 mb-4">{post.excerpt}</p>
            )}
            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-auto">
              {post.author?.name && <span className="font-medium">{post.author.name}</span>}
              {post.published_at && (
                <time dateTime={post.published_at}>{formatDistanceToNow(new Date(post.published_at), { addSuffix: true })}</time>
              )}
            </div>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link href={`${ARTICLES_BASE}/${post.slug}`} className="group block">
      <div className="border border-border/50 rounded-xl overflow-hidden bg-card hover:border-border transition-colors h-full flex flex-col">
        {post.cover_image && (
          <div className="relative aspect-[16/10] overflow-hidden">
            <Image
              src={post.cover_image}
              alt={post.cover_alt || post.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        )}
        <div className="p-5 flex flex-col flex-1">
          {categoryName && (
            <span className="text-xs font-medium text-primary mb-2">{categoryName}</span>
          )}
          <h3 className="font-semibold tracking-tight mb-2 group-hover:text-primary transition-colors line-clamp-2">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{post.excerpt}</p>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-auto pt-3 border-t border-border/30">
            {post.author?.name && <span className="font-medium">{post.author.name}</span>}
            {post.published_at && (
              <time dateTime={post.published_at}>{formatDistanceToNow(new Date(post.published_at), { addSuffix: true })}</time>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
