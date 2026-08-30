"use client"

import { motion, useScroll, useTransform } from "framer-motion"
import { ProductCard } from "@/components/ui/product-card"
import { useRef } from "react"
import Link from "next/link"
import { ArrowUpRight, Sparkles } from "lucide-react"
import type { Product } from "@/lib/types"

export function ParallaxProductShowcase({ products, title = "New Arrivals" }: { products: Product[]; title?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  })

  const y1 = useTransform(scrollYProgress, [0, 1], [0, -100])
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -200])
  const y3 = useTransform(scrollYProgress, [0, 1], [0, -150])

  if (!products || products.length === 0) return null

  const columns = [
    products.slice(0, 3),
    products.slice(3, 6),
    products.slice(6, 9),
  ]

  return (
    <section
      ref={containerRef}
      className="py-20 lg:py-32 bg-gradient-to-b from-[var(--paper-sunk)] to-[var(--paper)] border-b border-[var(--rule)] overflow-hidden relative"
    >
      {/* Decorative Background */}
      <div className="absolute inset-0 opacity-30">
        <motion.div
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full"
          style={{
            background: "radial-gradient(circle, var(--signal) 0%, transparent 70%)",
          }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      <div className="shell relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[var(--signal-wash)] to-transparent border border-[var(--signal)]/20">
            <Sparkles className="h-4 w-4 text-[var(--signal)]" />
            <span className="text-sm font-medium text-[var(--signal-ink)]">
              Just Dropped
            </span>
          </div>

          <h2 className="font-display text-4xl lg:text-6xl font-bold tracking-[-0.03em] text-[var(--ink)]">
            {title}
          </h2>

          <p className="text-lg text-[var(--ink-2)] max-w-2xl mx-auto">
            Be the first to get your hands on the latest tech accessories
          </p>
        </motion.div>

        {/* Parallax Columns */}
        <div className="hidden lg:grid grid-cols-3 gap-8 mb-12">
          {/* Column 1 */}
          <motion.div style={{ y: y1 }} className="space-y-8">
            {columns[0]?.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.6 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>

          {/* Column 2 */}
          <motion.div style={{ y: y2 }} className="space-y-8 mt-12">
            {columns[1]?.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 + 0.3, duration: 0.6 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>

          {/* Column 3 */}
          <motion.div style={{ y: y3 }} className="space-y-8 mt-6">
            {columns[2]?.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 + 0.6, duration: 0.6 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Mobile Grid (2-column app style on phones, smooth performance) */}
        <div className="lg:hidden grid grid-cols-2 gap-3 sm:gap-6 mb-10">
          {products.slice(0, 6).map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.04, duration: 0.4 }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>

        {/* View All Link */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8 }}
          className="text-center"
        >
          <Link
            href="/products"
            className="group inline-flex items-center gap-2 text-lg font-medium text-[var(--signal-ink)] hover:text-[var(--signal)] transition-colors"
          >
            <span>View All Products</span>
            <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
