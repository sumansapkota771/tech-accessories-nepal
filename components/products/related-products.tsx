import { ProductCard } from "@/components/ui/product-card"
import { getRelatedProducts } from "@/lib/catalog"
import type { Product } from "@/lib/types"

interface RelatedProductsProps {
  categoryId: string | null
  currentProductId: string
}

export async function RelatedProducts({ categoryId, currentProductId }: RelatedProductsProps) {
  if (!categoryId) return null

  const products = await getRelatedProducts(categoryId, currentProductId, 4)

  if (products.length === 0) {
    return null
  }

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
          {products.map((product: Product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
