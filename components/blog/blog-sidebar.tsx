import Link from "next/link"
import { cn } from "@/lib/utils"

interface Category {
  id: string
  name: string
  slug: string
}

interface BlogSidebarProps {
  categories: Category[]
  currentSlug?: string
}

export function BlogSidebar({ categories, currentSlug }: BlogSidebarProps) {
  return (
    <aside className="lg:sticky lg:top-24">
      <div className="bg-card border border-border/50 rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-4">Categories</h3>
        <nav className="space-y-1">
          <Link
            href="/tech-articles"
            className={cn(
              "block px-3 py-2 text-sm rounded-lg transition-colors",
              !currentSlug
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            All Posts
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/tech-articles/category/${cat.slug}`}
              className={cn(
                "block px-3 py-2 text-sm rounded-lg transition-colors",
                currentSlug === cat.slug
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {cat.name}
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  )
}
