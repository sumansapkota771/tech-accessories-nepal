"use client"

import { motion, useInView } from "framer-motion"
import { useRef, useEffect, useState } from "react"
import { Package, Users, Award, TrendingUp } from "lucide-react"

interface StatItemProps {
  icon: string
  value: number
  suffix?: string
  label: string
  color?: string
}

interface AnimatedStatsProps {
  title?: string
  description?: string
  statistics?: StatItemProps[]
}

const DEFAULT_STATS: StatItemProps[] = [
  {
    icon: "package",
    value: 500,
    suffix: "+",
    label: "Products",
    color: "var(--signal)",
  },
  {
    icon: "users",
    value: 10000,
    suffix: "+",
    label: "Happy Customers",
    color: "var(--brand-green)",
  },
  {
    icon: "award",
    value: 98,
    suffix: "%",
    label: "Satisfaction Rate",
    color: "var(--signal)",
  },
  {
    icon: "trending-up",
    value: 50,
    suffix: "+",
    label: "Verified Vendors",
    color: "var(--brand-green)",
  },
]

function renderStatIcon(iconName: string) {
  switch (iconName.toLowerCase()) {
    case "users":
      return <Users className="h-8 w-8" />
    case "award":
      return <Award className="h-8 w-8" />
    case "trending-up":
      return <TrendingUp className="h-8 w-8" />
    case "package":
    default:
      return <Package className="h-8 w-8" />
  }
}

export function AnimatedStats({
  title = "Trusted by Thousands",
  description = "Building Nepal's most trusted tech accessories marketplace",
  statistics = DEFAULT_STATS,
}: AnimatedStatsProps) {
  const statsList = statistics && statistics.length > 0 ? statistics : DEFAULT_STATS

  return (
    <section className="py-20 lg:py-28 bg-gradient-to-br from-[var(--signal)]/5 via-[var(--paper)] to-[var(--brand-green)]/5 border-y border-[var(--rule)]">
      <div className="shell">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-display text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[var(--ink)] mb-4">
            {title}
          </h2>
          <p className="text-lg text-[var(--ink-2)] max-w-2xl mx-auto">
            {description}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {statsList.map((st, i) => (
            <StatCard
              key={i}
              icon={renderStatIcon(st.icon)}
              value={st.value}
              suffix={st.suffix || "+"}
              label={st.label}
              color={st.color || (i % 2 === 0 ? "var(--signal)" : "var(--brand-green)")}
              delay={i * 0.1}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function StatCard({
  icon,
  value,
  suffix = "",
  label,
  color,
  delay = 0,
}: {
  icon: React.ReactNode
  value: number
  suffix?: string
  label: string
  color: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isInView) return

    let start = 0
    const end = value
    const duration = 2000
    const increment = end / (duration / 16)

    const timer = setInterval(() => {
      start += increment
      if (start >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 16)

    return () => clearInterval(timer)
  }, [isInView, value])

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay }}
      className="group relative"
    >
      <div className="relative p-8 rounded-3xl bg-white border border-[var(--rule)] hover:border-[var(--signal)]/30 transition-all duration-500 hover:shadow-2xl overflow-hidden">
        {/* Background Gradient */}
        <motion.div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${color}10, transparent 70%)`,
          }}
        />

        {/* Content */}
        <div className="relative z-10 text-center space-y-4">
          <motion.div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-2"
            style={{
              backgroundColor: `${color}15`,
              color: color,
            }}
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ duration: 0.3 }}
          >
            {icon}
          </motion.div>

          <div>
            <motion.div
              className="font-display text-5xl lg:text-6xl font-bold tracking-tight"
              style={{ color }}
              animate={{ scale: isInView ? [1, 1.05, 1] : 1 }}
              transition={{ duration: 0.5, delay: delay + 0.3 }}
            >
              {count.toLocaleString()}
              {suffix}
            </motion.div>

            <p className="text-sm lg:text-base font-medium text-[var(--ink-2)] mt-2">
              {label}
            </p>
          </div>
        </div>

        {/* Decorative Corner */}
        <div
          className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-10"
          style={{ backgroundColor: color }}
        />
      </div>
    </motion.div>
  )
}
