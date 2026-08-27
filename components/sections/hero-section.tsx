import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Shield, Truck, Headphones } from "lucide-react"

export function HeroSection() {
  return (
    <section className="relative bg-foreground text-background overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 min-h-[420px] lg:min-h-[520px] items-center">
          {/* Content */}
          <div className="space-y-5 py-10 lg:py-0 relative z-10">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-background/40">
                Nepal&apos;s Tech Marketplace
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.1] tracking-tight">
                The accessories
                <br />
                your devices{" "}
                <span className="text-primary">deserve.</span>
              </h1>
              <p className="text-sm sm:text-base text-background/55 max-w-md leading-relaxed">
                Premium tech accessories from verified sellers. Fast delivery across Nepal, cash on delivery available.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" asChild className="bg-background text-foreground hover:bg-background/90 px-7">
                <Link href="/products">
                  Browse Products <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="ghost" size="lg" asChild className="text-background/60 hover:text-background hover:bg-background/10 px-7">
                <Link href="/categories">Shop by Category</Link>
              </Button>
            </div>

            {/* Trust strip */}
            <div className="flex items-center gap-5 pt-3 text-xs text-background/35">
              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                <span>Warranty</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" />
                <span>Nationwide Delivery</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Headphones className="h-3.5 w-3.5" />
                <span>Customer Support</span>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="relative hidden lg:flex items-center justify-end">
            <div className="relative w-[440px] h-[440px]">
              <Image
                src="/placeholder-ivg3m.png"
                alt="Tech accessories collection"
                fill
                sizes="440px"
                className="object-contain"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
