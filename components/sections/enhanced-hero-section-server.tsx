import { createClient } from "@/lib/supabase/server"
import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Shield, Zap } from "lucide-react"
import { EnhancedHeroClient } from "./enhanced-hero-client"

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

export async function EnhancedHeroSection() {
  let heroContent: HeroContent | null = null

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("homepage_content")
      .select("*")
      .eq("section_type", "hero")
      .eq("is_active", true)
      .single()

    if (!error && data) {
      heroContent = data as HeroContent
    }
  } catch (error) {
    console.error("Error loading hero content:", error)
  }

  // Fallback to default content if database query fails
  const content: HeroContent = heroContent || {
    title: "Premium Tech. Zero Hassle.",
    subtitle: "Trusted by 10,000+ customers across Nepal",
    description: "From fast chargers to studio-quality audio — all verified, all authentic, delivered to your door across Nepal.",
    primary_image_url: "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800&h=800&fit=crop",
    badge_text: "Trusted by 10,000+ customers across Nepal",
    cta_primary_text: "Shop All Products",
    cta_primary_url: "/products",
    cta_secondary_text: "Browse Categories",
    cta_secondary_url: "/categories",
    metadata: {
      trust_indicators: [
        { icon: "shield", text: "Authentic Products" },
        { icon: "zap", text: "Fast Delivery" },
        { icon: "credit-card", text: "Cash on Delivery" },
      ],
      floating_badges: [
        { emoji: "⚡", title: "Fast Charging", subtitle: "65W GaN" },
        { emoji: "🎧", title: "Premium Audio", subtitle: "ANC Earbuds" },
      ],
      stats: { value: "500+", label: "Products Available" },
    },
  }

  // Split title for gradient effect (text after period gets gradient)
  const titleParts = content.title.split(".")
  const mainTitle = titleParts[0] + "."
  const gradientTitle = titleParts[1]?.trim() || ""

  return <EnhancedHeroClient content={content} mainTitle={mainTitle} gradientTitle={gradientTitle} />
}
