import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import type { Category } from "@/lib/types"

export async function CategoriesSection() {
  let categories: Category[] = []

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.from("categories").select("*").order("sort_order").limit(6)

    if (!error && data) {
      categories = data
    }
  } catch {
    // Supabase unavailable
  }

  if (categories.length === 0) return null

  return (
    <section className="py-14 lg:py-20">
      <div className="container mx-auto px-4">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-1.5">Browse</p>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Shop by Category</h2>
          </div>
          <Link
            href="/categories"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:flex items-center gap-1"
          >
            All categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.id}`}
              className="group block border border-border rounded-lg bg-card hover:border-foreground/10 transition-colors"
            >
              <div className="aspect-[4/3] relative bg-muted overflow-hidden rounded-t-lg">
                <Image
                  src={category.image_url || "/placeholder.svg?height=120&width=160"}
                  alt={category.name}
                  fill
                  sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw"
                  className="object-cover product-image-zoom"
                />
              </div>
              <div className="p-3 text-center">
                <h3 className="text-sm font-medium group-hover:text-primary transition-colors">
                  {category.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 text-center sm:hidden">
          <Link href="/categories" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1">
            View all categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
