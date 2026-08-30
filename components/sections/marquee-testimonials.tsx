import { createClient } from "@/lib/supabase/server"
import { Star, CheckCircle, Quote } from "lucide-react"
import Link from "next/link"

interface PublicReview {
  id: string
  rating: number
  comment: string | null
  created_at: string
  profiles: { full_name: string | null } | null
  products: { name: string; id: string } | null
}

/**
 * CustomerReviews — fetches up to 6 real published reviews from the database.
 * If no reviews exist, shows a simple placeholder encouraging the first review.
 */
export async function MarqueeTestimonials() {
  let reviews: PublicReview[] = []

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("reviews")
      .select(`
        id,
        rating,
        comment,
        created_at,
        profiles ( full_name ),
        products ( id, name )
      `)
      .eq("is_published", true)
      .gte("rating", 4)
      .order("created_at", { ascending: false })
      .limit(6)

    reviews = (data ?? []) as unknown as PublicReview[]
  } catch {
    // non-fatal
  }

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell band-tight">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block px-2.5 py-1 text-[0.6875rem] font-bold text-[var(--signal-ink)] uppercase tracking-[0.15em] bg-[var(--signal-wash)] rounded-sm border border-[var(--signal)]/20 mb-3">
              Customer Feedback
            </span>
            <h2 className="t-heading text-[var(--ink)]">Verified customer reviews</h2>
          </div>
          {reviews.length > 0 && (
            <Link
              href="/products"
              className="t-label text-[var(--signal-ink)] hover:text-[var(--signal)] transition-colors shrink-0 font-semibold"
            >
              Shop &amp; leave a review &rarr;
            </Link>
          )}
        </div>

        {reviews.length === 0 ? (
          /* Placeholder — transparent with border line */
          <div className="border border-dashed border-[var(--rule-strong)] rounded-sm py-12 px-8 text-center bg-transparent">
            <p className="t-label text-[var(--ink-3)] mb-2">No reviews yet</p>
            <p className="t-meta max-w-xs mx-auto">
              Be the first to share your experience — purchase a product and leave a review.
            </p>
            <Link
              href="/products"
              className="inline-block mt-5 t-label text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal-ink)] transition-colors"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function ReviewCard({ review }: { review: PublicReview }) {
  const name = review.profiles?.full_name ?? "Verified buyer"
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const dateStr = new Date(review.created_at).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
  })

  return (
    <article className="bg-transparent border border-[var(--rule)] rounded-sm p-6 flex flex-col justify-between gap-5 hover:border-[var(--signal)]/40 hover:shadow-sm transition-all duration-300">
      <div className="space-y-3.5">
        {/* Header: Stars & Rating badge */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < review.rating
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-[var(--rule-strong)]"
                }`}
              />
            ))}
          </div>

          <span className="inline-flex items-center gap-1 text-[0.625rem] font-semibold text-[var(--brand-green)] px-1.5 py-0.5 rounded-sm bg-emerald-500/10 dark:bg-emerald-500/20">
            <CheckCircle className="h-2.5 w-2.5" />
            Verified
          </span>
        </div>

        {/* Review text */}
        {review.comment && (
          <p className="text-[0.875rem] text-[var(--ink)] leading-relaxed line-clamp-3">
            &ldquo;{review.comment}&rdquo;
          </p>
        )}
      </div>

      {/* Footer — reviewer + product with color hierarchy */}
      <footer className="flex items-center gap-3 pt-3 border-t border-[var(--rule)]">
        {/* Initials avatar */}
        <div
          className="h-8 w-8 rounded-full bg-[var(--signal-wash)] border border-[var(--signal)]/30 flex items-center justify-center text-[0.6875rem] font-bold text-[var(--signal-ink)] shrink-0 select-none"
          aria-hidden
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[var(--ink)] truncate">{name}</p>
          {review.products && (
            <p className="text-[0.6875rem] text-[var(--ink-3)] truncate mt-0.5">
              <Link
                href={`/products/${review.products.id}`}
                className="hover:text-[var(--signal-ink)] transition-colors font-medium"
              >
                {review.products.name}
              </Link>
              <span className="text-[var(--rule-strong)]"> &bull; </span>
              {dateStr}
            </p>
          )}
        </div>
      </footer>
    </article>
  )
}
