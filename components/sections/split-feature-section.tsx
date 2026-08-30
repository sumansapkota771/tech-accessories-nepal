"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, CheckCircle2, Shield, Truck, Award } from "lucide-react"

interface StandardFeatureItem {
  icon: string
  title: string
  description: string
}

interface SplitFeatureSectionProps {
  badge?: string
  title?: string
  description?: string
  imageUrl?: string
  ctaText?: string
  ctaUrl?: string
  ratingValue?: string
  ratingLabel?: string
  deliveryValue?: string
  deliveryLabel?: string
  features?: StandardFeatureItem[]
}

const DEFAULT_FEATURES: StandardFeatureItem[] = [
  {
    icon: "shield",
    title: "100% Authentic",
    description: "Only genuine products from verified distributors",
  },
  {
    icon: "truck",
    title: "Fast Delivery",
    description: "Nationwide delivery with real-time tracking",
  },
  {
    icon: "award",
    title: "Warranty Included",
    description: "Manufacturer warranty on all products",
  },
]

function renderFeatureIcon(iconName: string) {
  switch (iconName.toLowerCase()) {
    case "truck":
      return <Truck className="h-5 w-5" />
    case "award":
      return <Award className="h-5 w-5" />
    case "shield":
    default:
      return <Shield className="h-5 w-5" />
  }
}

export function SplitFeatureSection({
  badge = "Why Choose Us",
  title = "Quality You Can Rely On",
  description = "We partner with authorized distributors to bring you authentic tech accessories at the best prices. Every product is verified, tested, and backed by warranty.",
  imageUrl = "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=1000&fit=crop",
  ctaText = "Learn More About Us",
  ctaUrl = "/about",
  ratingValue = "4.9★",
  ratingLabel = "Customer Rating",
  deliveryValue = "24h",
  deliveryLabel = "Fast Delivery",
  features = DEFAULT_FEATURES,
}: SplitFeatureSectionProps) {
  const featureItems = features && features.length > 0 ? features : DEFAULT_FEATURES

  // Split title if it contains spaces to create visual gradient hierarchy
  const titleWords = title.split(" ")
  const half = Math.ceil(titleWords.length / 2)
  const firstHalf = titleWords.slice(0, half).join(" ")
  const secondHalf = titleWords.slice(half).join(" ")

  return (
    <section className="py-20 lg:py-32 bg-[var(--paper)] border-b border-[var(--rule)] overflow-hidden">
      <div className="shell">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[var(--brand-green)]/10 to-transparent border border-[var(--brand-green)]/20">
                <CheckCircle2 className="h-4 w-4 text-[var(--brand-green)]" />
                <span className="text-sm font-medium text-[var(--brand-green)]">
                  {badge}
                </span>
              </div>

              <h2 className="font-display text-4xl lg:text-6xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                {firstHalf}
                {secondHalf && (
                  <>
                    <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--brand-green)] to-[var(--signal)]">
                      {secondHalf}
                    </span>
                  </>
                )}
              </h2>

              <p className="text-lg text-[var(--ink-2)] leading-relaxed max-w-xl">
                {description}
              </p>
            </div>

            {/* Features List */}
            <div className="space-y-4">
              {featureItems.map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1, duration: 0.5 }}
                  className="flex items-start gap-4 p-4 rounded-2xl hover:bg-[var(--paper-sunk)] transition-colors group"
                >
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--brand-green)]/10 to-[var(--signal)]/10 flex items-center justify-center text-[var(--brand-green)] group-hover:scale-110 transition-transform">
                    {renderFeatureIcon(feature.icon)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--ink)] mb-1">{feature.title}</h3>
                    <p className="text-sm text-[var(--ink-2)]">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <Button size="lg" variant="default" asChild className="group">
              <Link href={ctaUrl} className="inline-flex items-center gap-2">
                {ctaText}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </motion.div>

          {/* Right: Visual */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            {/* Main Image */}
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl">
              <Image
                src={imageUrl}
                alt={title}
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </div>

            {/* Floating Cards */}
            {ratingValue && (
              <motion.div
                className="absolute -top-3 -right-2 md:-top-8 md:-right-8 bg-white dark:bg-[var(--paper-raised)] rounded-xl md:rounded-2xl shadow-xl p-3 md:p-6 border border-[var(--rule)]"
                animate={{
                  y: [0, -6, 0],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <div className="flex items-center gap-2.5 md:gap-4">
                  <div className="w-9 h-9 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-gradient-to-br from-[var(--signal)] to-[var(--brand-green)] flex items-center justify-center">
                    <Award className="h-4.5 w-4.5 md:h-6 md:w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-base md:text-2xl font-bold text-[var(--ink)]">{ratingValue}</p>
                    <p className="text-[10px] md:text-xs text-[var(--ink-2)]">{ratingLabel}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {deliveryValue && (
              <motion.div
                className="absolute -bottom-3 -left-2 md:-bottom-8 md:-left-8 bg-white dark:bg-[var(--paper-raised)] rounded-xl md:rounded-2xl shadow-xl p-3 md:p-6 border border-[var(--rule)]"
                animate={{
                  y: [0, 6, 0],
                }}
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5,
                }}
              >
                <div className="flex items-center gap-2.5 md:gap-4">
                  <div className="w-9 h-9 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-gradient-to-br from-[var(--brand-green)] to-[var(--signal)] flex items-center justify-center">
                    <Truck className="h-4.5 w-4.5 md:h-6 md:w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-base md:text-2xl font-bold text-[var(--ink)]">{deliveryValue}</p>
                    <p className="text-[10px] md:text-xs text-[var(--ink-2)]">{deliveryLabel}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Background Decoration */}
            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-br from-[var(--signal)]/10 via-transparent to-[var(--brand-green)]/10 rounded-full blur-3xl" />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
