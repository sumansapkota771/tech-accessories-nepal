"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/client"
import { Header } from "@/components/layout/header"
import { FooterStatic } from "@/components/layout/footer-static"
import { AccountSidebar } from "@/components/account/account-sidebar"
import { Button } from "@/components/ui/button"
import { Star, MessageSquare } from "lucide-react"
import type { User } from "@supabase/supabase-js"

interface ReviewProduct {
  id: string
  name: string
  image_url: string | null
}

interface ReviewWithProduct {
  id: string
  rating: number
  title: string | null
  comment: string | null
  created_at: string
  products: ReviewProduct | ReviewProduct[] | null
}

function getProduct(review: ReviewWithProduct) {
  if (!review.products) return null
  return Array.isArray(review.products) ? review.products[0] : review.products
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < rating ? "fill-[var(--signal)] text-[var(--signal)]" : "text-[var(--rule-strong)]"
          }`}
        />
      ))}
    </div>
  )
}

export default function AccountReviewsPage() {
  const [user, setUser] = useState<User | null>(null)
  const [reviews, setReviews] = useState<ReviewWithProduct[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.href = "/auth/login?redirect=/account/reviews"
        return
      }
      setUser(user)

      const { data } = await supabase
        .from("reviews")
        .select("id, rating, title, comment, created_at, products(id, name, image_url)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      setReviews(
        (data || []).map((r: { id: string; rating: number; title: string | null; comment: string | null; created_at: string; products: ReviewProduct | ReviewProduct[] | null }) => ({
          ...r,
          products: Array.isArray(r.products) ? r.products[0] : r.products,
        }))
      )
      setLoading(false)
    }

    fetchData()
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <main className="flex-1">
        <div className="shell py-10 lg:py-14 overflow-x-clip">
          <div className="mb-10 pb-8 border-b border-[var(--rule)]">
            <p className="t-label text-[var(--signal-ink)] mb-2">Member Portal</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              My Reviews
            </h1>
            <p className="t-body text-base text-[var(--ink-2)] mt-1">
              Feedback, ratings, and verified product impressions you&apos;ve shared with the community.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start min-w-0">
            <div className="lg:col-span-3 lg:sticky lg:top-24">
              <AccountSidebar />
            </div>
            <div className="lg:col-span-9 min-w-0">
              {loading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-32 bg-[var(--paper-sunk)] animate-pulse rounded-sm border border-[var(--rule)]" />
                  ))}
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-20 px-6 rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)]">
                  <div className="w-12 h-12 rounded-sm bg-[var(--paper-raised)] border border-[var(--rule)] flex items-center justify-center mx-auto mb-4 text-[var(--ink-3)]">
                    <MessageSquare className="h-6 w-6" strokeWidth={1.5} />
                  </div>
                  <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2 tracking-tight">
                    No reviews published yet
                  </p>
                  <p className="t-body text-sm text-[var(--ink-2)] max-w-sm mx-auto mb-6">
                    After receiving your delivered accessories, write a review on the product page to help fellow buyers.
                  </p>
                  <Button variant="signal" size="sm" asChild>
                    <Link href="/products">Browse Catalogue</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => {
                    const product = getProduct(review)
                    return (
                      <div
                        key={review.id}
                        className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-5 transition-all hover:border-[var(--rule-strong)]"
                      >
                        <div className="flex gap-4 items-start">
                          {product?.image_url && (
                            <Link
                              href={`/products/${product.id}`}
                              className="relative shrink-0 w-16 h-16 block rounded-sm border border-[var(--rule)] bg-[var(--paper)] overflow-hidden"
                            >
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </Link>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <Link
                                  href={`/products/${product?.id}`}
                                  className="font-display text-base font-bold text-[var(--ink)] hover:text-[var(--signal-ink)] transition-colors line-clamp-1"
                                >
                                  {product?.name}
                                </Link>
                                <div className="mt-1 flex items-center gap-2">
                                  <StarRating rating={review.rating} />
                                  <span className="t-meta font-bold text-[var(--ink)]">{review.rating} / 5</span>
                                </div>
                              </div>
                              <span className="t-meta text-[var(--ink-3)] shrink-0">
                                {new Date(review.created_at).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            {review.title && (
                              <p className="font-semibold text-sm text-[var(--ink)] mt-2.5">{review.title}</p>
                            )}
                            {review.comment && (
                              <p className="t-body text-sm text-[var(--ink-2)] mt-1 line-clamp-3 leading-relaxed">
                                {review.comment}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <FooterStatic />
    </div>
  )
}
