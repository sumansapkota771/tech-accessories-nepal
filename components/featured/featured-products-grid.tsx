import { ProductCard } from "@/components/ui/product-card"
import { getActiveProducts } from "@/lib/catalog"
import type { Product } from "@/lib/types"

export async function FeaturedProductsGrid() {
  const all = await getActiveProducts()
  const products = all.filter((p) => p.is_featured)

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No featured products available at the moment.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {products.length} featured product{products.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product: Product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}
