import { createClient } from "@/lib/supabase/server"
import { ProductCard } from "@/components/ui/product-card"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"
import type { Product } from "@/lib/types"

interface RelatedProductsProps {
  categoryId: string | null
  currentProductId: string
}

export async function RelatedProducts({ categoryId, currentProductId }: RelatedProductsProps) {
  if (!categoryId) return null

  const supabase = await createClient()

  const { data: products, error } = await supabase
    .from("products")
    .select(`
      *,
      categories (
        id,
        name
      )
    `)
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .neq("id", currentProductId)
    .limit(4)

  if (error || !products || products.length === 0) {
    return null
  }

  const ratings = await getProductRatings(supabase, products.map((p) => p.id))
  const productsWithRatings = attachRatings(products, ratings)

  return (
    <section className="py-20 lg:py-28 border-t border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <div className="mb-12">
          <p className="t-label text-[var(--signal-ink)] mb-2">Complementary Gear</p>
          <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink)]">
            Related Accessories
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
          {productsWithRatings.map((product: Product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
