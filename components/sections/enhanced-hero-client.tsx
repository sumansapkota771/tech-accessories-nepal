"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Shield, Zap, Sparkles, CreditCard } from "lucide-react"
import { useState, useRef } from "react"

interface HeroContent {
  title: string
  subtitle: string
  description: string
  primary_image_url: string
  badge_text: string
  cta_primary_text: string
  cta_primary_url: string
  cta_secondary_text: string
  cta_secondary_url: string
  metadata: {
    trust_indicators?: Array<{ icon: string; text: string }>
    floating_badges?: Array<{ emoji: string; title: string; subtitle: string }>
    stats?: { value: string; label: string }
  }
}

interface Props {
  content: HeroContent
  mainTitle: string
  gradientTitle: string
}

const iconMap: Record<string, any> = {
  shield: Shield,
  zap: Zap,
  "credit-card": CreditCard,
  sparkles: Sparkles,
}

export function EnhancedHeroClient({ content, mainTitle, gradientTitle }: Props) {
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
            {content.badge_text && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--signal-wash)] border border-[var(--signal)]/20"
              >
                <Sparkles className="h-4 w-4 text-[var(--signal)]" />
                <span className="text-sm font-medium text-[var(--signal-ink)]">
                  {content.badge_text}
                </span>
              </motion.div>
            )}

            <div className="space-y-6">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="font-display text-[3.5rem] sm:text-[5rem] lg:text-[6rem] font-bold leading-[0.95] tracking-[-0.04em] text-[var(--ink)]"
              >
                {mainTitle}
                <br />
                {gradientTitle && (
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--signal)] to-[var(--brand-green)]">
                    {gradientTitle}
                  </span>
                )}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                className="text-lg max-w-xl text-[var(--ink-2)] leading-relaxed"
              >
                {content.description}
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
                <Link href={content.cta_primary_url} className="inline-flex items-center gap-2">
                  {content.cta_primary_text}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base">
                <Link href={content.cta_secondary_url}>{content.cta_secondary_text}</Link>
              </Button>
            </motion.div>

            {/* Trust Indicators */}
            {content.metadata.trust_indicators && content.metadata.trust_indicators.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.8 }}
                className="flex flex-wrap gap-8 pt-4"
              >
                {content.metadata.trust_indicators.map((indicator, idx) => {
                  const IconComponent = iconMap[indicator.icon] || Shield
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <IconComponent className="h-5 w-5 text-[var(--signal)]" />
                      <span className="text-sm text-[var(--ink-2)]">{indicator.text}</span>
                    </div>
                  )
                })}
              </motion.div>
            )}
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
                  src={content.primary_image_url}
                  alt="Premium tech accessories"
                  width={800}
                  height={800}
                  className="object-cover w-full h-full"
                  priority
                />
              </div>

              {/* Floating Badges */}
              {content.metadata.floating_badges?.map((badge, idx) => (
                <motion.div
                  key={idx}
                  className={`absolute bg-white shadow-2xl rounded-2xl p-4 border border-[var(--rule)] ${
                    idx === 0 ? "-top-6 -right-6" : "-bottom-6 -left-6"
                  }`}
                  animate={{
                    y: idx === 0 ? [0, -10, 0] : [0, 10, 0],
                  }}
                  transition={{
                    duration: idx === 0 ? 3 : 3.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: idx === 0 ? 0 : 0.5,
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[var(--signal-wash)] flex items-center justify-center">
                      <span className="text-2xl">{badge.emoji}</span>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--ink-3)]">{badge.title}</p>
                      <p className="text-sm font-bold text-[var(--ink)]">{badge.subtitle}</p>
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Stats Badge */}
              {content.metadata.stats && (
                <motion.div
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-lg shadow-2xl rounded-2xl p-6 border border-[var(--rule)]"
                  animate={{
                    scale: [1, 1.05, 1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <div className="text-center">
                    <p className="text-4xl font-bold text-[var(--signal)]">
                      {content.metadata.stats.value}
                    </p>
                    <p className="text-sm text-[var(--ink-2)] mt-1">
                      {content.metadata.stats.label}
                    </p>
                  </div>
                </motion.div>
              )}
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
