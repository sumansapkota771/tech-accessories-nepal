"use client"

import { motion } from "framer-motion"
import { Star } from "lucide-react"

const testimonials = [
  {
    name: "Rajesh Kumar",
    location: "Kathmandu",
    rating: 5,
    text: "Best place for authentic tech accessories. Fast delivery and great quality!",
    avatar: "👨‍💼",
  },
  {
    name: "Sita Sharma",
    location: "Pokhara",
    rating: 5,
    text: "Bought a fast charger, works perfectly. Highly recommended!",
    avatar: "👩‍💻",
  },
  {
    name: "Amit Thapa",
    location: "Lalitpur",
    rating: 5,
    text: "Genuine products with warranty. Very satisfied with my purchase.",
    avatar: "👨‍🎓",
  },
  {
    name: "Priya Rai",
    location: "Biratnagar",
    rating: 5,
    text: "Quick delivery and excellent customer service. Will buy again!",
    avatar: "👩‍🔬",
  },
  {
    name: "Bikash Gurung",
    location: "Butwal",
    rating: 5,
    text: "Great prices and authentic products. My go-to store for accessories.",
    avatar: "👨‍💼",
  },
]

export function MarqueeTestimonials() {
  return (
    <section className="py-16 lg:py-20 bg-gradient-to-r from-[var(--signal)]/5 via-[var(--paper)] to-[var(--brand-green)]/5 border-y border-[var(--rule)] overflow-hidden">
      <div className="mb-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-display text-3xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-4">
            Loved by Customers
          </h2>
          <p className="text-lg text-[var(--ink-2)]">
            Join thousands of satisfied customers across Nepal
          </p>
        </motion.div>
      </div>

      {/* Infinite Scroll Marquee */}
      <div className="relative">
        <div className="flex gap-6 animate-marquee">
          {[...testimonials, ...testimonials].map((testimonial, idx) => (
            <TestimonialCard key={idx} testimonial={testimonial} />
          ))}
        </div>

        {/* Gradient Fades */}
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[var(--paper)] to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[var(--paper)] to-transparent pointer-events-none" />
      </div>

      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }

        .animate-marquee {
          animation: marquee 40s linear infinite;
          width: fit-content;
        }

        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  )
}

function TestimonialCard({ testimonial }: { testimonial: typeof testimonials[0] }) {
  return (
    <motion.div
      whileHover={{ scale: 1.05, y: -5 }}
      className="flex-shrink-0 w-[350px] p-6 rounded-2xl bg-white border border-[var(--rule)] shadow-lg hover:shadow-2xl transition-shadow duration-300"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--signal)] to-[var(--brand-green)] flex items-center justify-center text-2xl">
          {testimonial.avatar}
        </div>
        <div>
          <p className="font-semibold text-[var(--ink)]">{testimonial.name}</p>
          <p className="text-sm text-[var(--ink-3)]">{testimonial.location}</p>
        </div>
      </div>

      <div className="flex gap-1 mb-3">
        {Array.from({ length: testimonial.rating }).map((_, i) => (
          <Star key={i} className="h-4 w-4 fill-[var(--signal)] text-[var(--signal)]" />
        ))}
      </div>

      <p className="text-sm text-[var(--ink-2)] leading-relaxed">
        "{testimonial.text}"
      </p>
    </motion.div>
  )
}
