import { redirect } from "next/navigation"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { AccountSidebar } from "@/components/account/account-sidebar"
import { ProductCard } from "@/components/ui/product-card"
import { Heart } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { getProductRatings, attachRatings } from "@/lib/get-product-ratings"
import type { Product } from "@/lib/types"

export default async function WishlistPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/account/wishlist")
  }

  const { data: wishlistItems } = await supabase
    .from("wishlists")
    .select(`
      id,
      products (
        *,
        categories ( id, name ),
        vendors ( id, store_name, slug )
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const products = ((wishlistItems || []).map((item: { id: string; products: Product[] | null }) => {
    const p = item.products
    return Array.isArray(p) ? p[0] : p
  }).filter(Boolean)) as Product[]
  const ratings = await getProductRatings(supabase, products.map((p) => p.id))
  const productsWithRatings = attachRatings(products, ratings)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-10 lg:py-14 overflow-x-clip">
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Member Portal</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              My Wishlist
            </h1>
            <p className="t-body text-base text-[var(--ink-2)] mt-1">
              Curated hardware and accessories saved for future purchase or price tracking.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start min-w-0">
            <div className="lg:col-span-3 lg:sticky lg:top-24">
              <AccountSidebar />
            </div>
            <div className="lg:col-span-9 min-w-0">
              {productsWithRatings.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
                  {productsWithRatings.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 px-6 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)]">
                  <div className="w-12 h-12 rounded-sm bg-[var(--paper-raised)] border border-[var(--rule)] flex items-center justify-center mx-auto mb-4 text-[var(--ink-3)]">
                    <Heart className="h-6 w-6" strokeWidth={1.5} />
                  </div>
                  <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2 tracking-tight">
                    Your wishlist is empty
                  </p>
                  <p className="t-body text-sm text-[var(--ink-2)] max-w-sm mx-auto mb-6">
                    Tap the bookmark heart icon on any accessory or gear piece to store it in your private list.
                  </p>
                  <a
                    href="/products"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-sm bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:bg-[var(--signal)] transition-colors"
                  >
                    Browse Catalogue
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

