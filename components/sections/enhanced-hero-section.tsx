"use client"

import { motion, useMotionValue, useSpring, useTransform, useAnimationFrame } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Sparkles, Shield, Zap } from "lucide-react"
import { useState, useRef } from "react"

export function EnhancedHeroSection() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden bg-gradient-to-br from-[var(--paper)] via-[var(--paper-sunk)] to-[var(--paper)] pt-16 pb-24 lg:pt-24 lg:pb-32 border-b border-[var(--rule)]"
    >
      {/* Animated Gradient Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-20 left-20 w-96 h-96 rounded-full opacity-20"
          style={{
            background: "radial-gradient(circle, var(--signal) 0%, transparent 70%)",
            x: mousePosition.x * 0.02,
            y: mousePosition.y * 0.02,
          }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 right-20 w-[500px] h-[500px] rounded-full opacity-15"
          style={{
            background: "radial-gradient(circle, var(--brand-green) 0%, transparent 70%)",
            x: mousePosition.x * -0.015,
            y: mousePosition.y * -0.015,
          }}
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.15, 0.25, 0.15],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      <div className="shell relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="lg:col-span-6 space-y-10"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--signal-wash)] border border-[var(--signal)]/20"
            >
              <Sparkles className="h-4 w-4 text-[var(--signal)]" />
              <span className="text-sm font-medium text-[var(--signal-ink)]">
                Trusted by 10,000+ customers across Nepal
              </span>
            </motion.div>

            <div className="space-y-6">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="font-display text-[3.5rem] sm:text-[5rem] lg:text-[6rem] font-bold leading-[0.95] tracking-[-0.04em] text-[var(--ink)]"
              >
                Premium Tech.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--signal)] to-[var(--brand-green)]">
                  Zero Hassle.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                className="text-lg max-w-xl text-[var(--ink-2)] leading-relaxed"
              >
                From fast chargers to studio-quality audio — all verified, all authentic,
                delivered to your door across Nepal.
              </motion.p>
            </div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Button size="lg" variant="signal" asChild className="group text-base">
                <Link href="/products" className="inline-flex items-center gap-2">
                  Shop All Products
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base">
                <Link href="/categories">Browse Categories</Link>
              </Button>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="flex flex-wrap gap-8 pt-4"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[var(--signal)]" />
                <span className="text-sm text-[var(--ink-2)]">Authentic Products</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-[var(--brand-green)]" />
                <span className="text-sm text-[var(--ink-2)]">Fast Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">💳</span>
                <span className="text-sm text-[var(--ink-2)]">Cash on Delivery</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Hero Visual with Floating Cards */}
          <div className="lg:col-span-6 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, duration: 1 }}
              className="relative"
            >
              {/* Main Image */}
              <div className="aspect-square w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--paper-sunk)] to-[var(--paper)] shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800&h=800&fit=crop"
                  alt="Premium tech accessories"
                  width={800}
                  height={800}
                  className="object-cover w-full h-full"
                  priority
                />
              </div>

              {/* Floating Badge 1 */}
              <motion.div
                className="absolute -top-3 -right-2 md:-top-6 md:-right-6 bg-white dark:bg-[var(--paper-raised)] shadow-xl rounded-xl md:rounded-2xl p-2.5 md:p-4 border border-[var(--rule)]"
                animate={{
                  y: [0, -6, 0],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-gradient-to-br from-[var(--signal)] to-[var(--brand-green)] flex items-center justify-center">
                    <span className="text-lg md:text-2xl">⚡</span>
                  </div>
                  <div>
                    <p className="text-[10px] md:text-xs text-[var(--ink-3)]">Fast Charging</p>
                    <p className="text-xs md:text-sm font-bold text-[var(--ink)]">65W GaN</p>
                  </div>
                </div>
              </motion.div>

              {/* Floating Badge 2 */}
              <motion.div
                className="absolute -bottom-3 -left-2 md:-bottom-6 md:-left-6 bg-white dark:bg-[var(--paper-raised)] shadow-xl rounded-xl md:rounded-2xl p-2.5 md:p-4 border border-[var(--rule)]"
                animate={{
                  y: [0, 6, 0],
                }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5,
                }}
              >
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-gradient-to-br from-[var(--brand-green)] to-[var(--signal)] flex items-center justify-center">
                    <span className="text-lg md:text-2xl">🎧</span>
                  </div>
                  <div>
                    <p className="text-[10px] md:text-xs text-[var(--ink-3)]">Premium Audio</p>
                    <p className="text-xs md:text-sm font-bold text-[var(--ink)]">ANC Earbuds</p>
                  </div>
                </div>
              </motion.div>

              {/* Stats Badge (Subtle on mobile) */}
              <motion.div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/95 dark:bg-[var(--paper-raised)]/95 backdrop-blur-lg shadow-xl rounded-xl md:rounded-2xl p-3 md:p-6 border border-[var(--rule)]"
                animate={{
                  scale: [1, 1.03, 1],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <div className="text-center">
                  <p className="text-2xl md:text-4xl font-bold text-[var(--signal)]">500+</p>
                  <p className="text-[11px] md:text-sm text-[var(--ink-2)] mt-0.5">Products Available</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{
          y: [0, 10, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <div className="w-6 h-10 border-2 border-[var(--ink-3)] rounded-full flex justify-center pt-2">
          <motion.div
            className="w-1.5 h-1.5 bg-[var(--ink-3)] rounded-full"
            animate={{
              y: [0, 12, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>
      </motion.div>
    </section>
  )
}
