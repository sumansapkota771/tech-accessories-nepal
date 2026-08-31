import { notFound } from "next/navigation"
import Link from "next/link"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { ProductDetails } from "@/components/products/product-details"
import { RelatedProducts } from "@/components/products/related-products"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import { getGuidesForProduct, getProductById, getProductReviews } from "@/lib/catalog"
import { getProductSchema, getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { IS_MOCK } from "@/lib/data-source"
import type { Metadata } from "next"

interface ProductPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params
  const product = await getProductById(id)

  if (!product) return { title: "Product Not Found" }

  return {
    title: `${product.name} - Tech Accessories Nepal`,
    description: product.description?.slice(0, 160) || `Buy ${product.name} at Tech Accessories Nepal. Price: Rs. ${product.price.toLocaleString()}`,
    openGraph: {
      title: product.name,
      description: product.description?.slice(0, 160) || `Buy ${product.name} at Tech Accessories Nepal`,
      images: product.image_url ? [{ url: product.image_url, alt: product.name }] : [],
      type: "website",
    },
    alternates: { canonical: getCanonicalUrl(`/products/${id}`) },
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params
  const product = await getProductById(id)

  if (!product) {
    notFound()
  }

  let user: { id: string } | null = null
  if (!IS_MOCK) {
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()
    user = authUser
  }

  const reviews = await getProductReviews(id)

  const existingReview = user ? reviews.find((r) => r.user_id === user.id) || null : null

  let canReview = false
  if (user && !existingReview && !IS_MOCK) {
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()
    const { data: purchasedItems } = await supabase
      .from("order_items")
      .select("id, orders!inner ( user_id, status ), suborders ( status )")
      .eq("product_id", id)
      .eq("orders.user_id", user.id)

    canReview = (purchasedItems || []).some(
      (item: { id: string; orders: { user_id: string; status: string }[]; suborders: { status: string }[] }) => {
        const suborderStatus = item.suborders?.[0]?.status
        const orderStatus = item.orders?.[0]?.status
        return suborderStatus === "delivered" || (!item.suborders?.length && orderStatus === "delivered")
      },
    )
  }

  const guides = await getGuidesForProduct(product.id)

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    ...(product.categories ? [{ label: product.categories.name, href: `/categories/${product.categories.id}` }] : []),
    { label: product.name },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <JsonLdScript data={getProductSchema({
          ...product,
          avg_rating: reviews.length > 0
            ? reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / reviews.length
            : undefined,
          review_count: reviews.length,
        })} />
        <JsonLdScript
          data={getBreadcrumbSchema([
            { name: "Home", url: "/" },
            { name: "Products", url: "/products" },
            ...(product.categories
              ? [{ name: product.categories.name, url: `/categories/${product.categories.id}` }]
              : []),
            { name: product.name, url: `/products/${product.id}` },
          ])}
        />
        <div className="shell pt-6 lg:pt-8">
          <Breadcrumbs items={breadcrumbItems} />
        </div>

        <ProductDetails
          product={product}
          reviews={reviews}
          canReview={canReview}
          hasExistingReview={!!existingReview}
          isLoggedIn={!!user}
          currentUserId={user?.id}
        />
        <RelatedProducts categoryId={product.category_id} currentProductId={product.id} />

        {guides.length > 0 && (
          <section className="border-t border-[var(--rule)] bg-[var(--paper-sunk)]">
            <div className="shell py-14">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="t-label text-[var(--signal-ink)] uppercase tracking-widest mb-1">Know before you buy</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em]">Guides for this product</h2>
                </div>
                <Link
                  href="/tech-articles"
                  className="t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
                >
                  All guides
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {guides.slice(0, 3).map((guide) => (
                  <Link
                    key={guide.id}
                    href={`/tech-articles/${guide.slug}`}
                    className="group flex flex-col gap-2 border border-[var(--rule)] bg-[var(--paper)] p-5 hover:border-[var(--signal)]/50 transition-colors"
                  >
                    <h3 className="font-display text-lg font-bold tracking-[-0.02em] leading-snug group-hover:text-[var(--signal-ink)] transition-colors">
                      {guide.title}
                    </h3>
                    {guide.excerpt && <p className="t-body text-sm text-[var(--ink-2)] line-clamp-2">{guide.excerpt}</p>}
                    <p className="t-meta text-[var(--ink-3)] mt-auto pt-2">
                      {guide.author_name ? `${guide.author_name} · ` : ""}
                      {guide.reading_time} min read
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
