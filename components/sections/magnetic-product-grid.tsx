"use client"

import { motion, useMotionValue, useTransform, useSpring } from "framer-motion"
import { ProductCard } from "@/components/ui/product-card"
import Link from "next/link"
import { ArrowUpRight, Flame } from "lucide-react"
import { useRef, useState } from "react"
import type { Product } from "@/lib/types"

export function MagneticProductGrid({ products, title = "Featured Products" }: { products: Product[]; title?: string }) {
  if (!products || products.length === 0) return null

  return (
    <section className="py-20 lg:py-32 bg-[var(--paper)] border-b border-[var(--rule)] relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-30">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, var(--rule) 1px, transparent 0)`,
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="shell relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6"
        >
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[var(--signal-wash)] to-transparent border border-[var(--signal)]/20">
              <Flame className="h-4 w-4 text-[var(--signal)]" />
              <span className="text-sm font-medium text-[var(--signal-ink)]">Hot Picks</span>
            </div>
            <h2 className="font-display text-4xl lg:text-6xl font-bold tracking-[-0.03em] text-[var(--ink)]">
              {title}
            </h2>
            <p className="text-lg text-[var(--ink-2)] max-w-2xl">
              Handpicked products that combine quality, innovation, and value
            </p>
          </div>

          <Link
            href="/featured"
            className="group inline-flex items-center gap-2 text-[var(--signal-ink)] hover:text-[var(--signal)] font-medium transition-colors"
          >
            <span>View All</span>
            <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </motion.div>

        {/* Magnetic Product Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
          {products.slice(0, 8).map((product, idx) => (
            <MagneticCard key={product.id} delay={idx * 0.04}>
              <ProductCard product={product} />
            </MagneticCard>
          ))}
        </div>
      </div>
    </section>
  )
}

function MagneticCard({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [isHovered, setIsHovered] = useState(false)

  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const xSpring = useSpring(x, { stiffness: 400, damping: 30 })
  const ySpring = useSpring(y, { stiffness: 400, damping: 30 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return

    const rect = ref.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2

    const distanceX = e.clientX - centerX
    const distanceY = e.clientY - centerY

    const maxDistance = 50
    const moveX = (distanceX / rect.width) * maxDistance
    const moveY = (distanceY / rect.height) * maxDistance

    x.set(moveX)
    y.set(moveY)
  }

  const handleMouseLeave = () => {
    x.set(0)
    y.set(0)
    setIsHovered(false)
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        x: xSpring,
        y: ySpring,
      }}
      className="relative"
    >
      <motion.div
        animate={{
          scale: isHovered ? 1.02 : 1,
        }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.div>

      {/* Magnetic Glow Effect */}
      <motion.div
        className="absolute -inset-4 bg-gradient-to-r from-[var(--signal)]/10 via-[var(--brand-green)]/10 to-[var(--signal)]/10 rounded-3xl blur-xl -z-10"
        animate={{
          opacity: isHovered ? 1 : 0,
        }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  )
}
