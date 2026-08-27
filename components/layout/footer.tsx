import Link from "next/link"
import { Mail, Phone, MapPin } from "lucide-react"

export function Footer() {
  return (
    <footer className="border-t bg-foreground text-background">
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2">
              <img src="/logo-mark.png" alt="Tech Accessories Nepal" className="h-7 w-7 object-contain brightness-0 invert" />
              <span className="font-bold text-base tracking-tight">
                Tech Accessories <span className="text-primary">Nepal</span>
              </span>
            </div>
            <p className="text-sm text-background/50 leading-relaxed max-w-xs">
              Premium tech accessories from trusted brands. Competitive prices, fast delivery across Nepal, and dedicated customer support.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <span className="text-xs text-background/30 uppercase tracking-wider font-medium">Follow us</span>
            </div>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-background/35">Shop</h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/products" className="text-sm text-background/60 hover:text-background transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/featured" className="text-sm text-background/60 hover:text-background transition-colors">
                  Featured
                </Link>
              </li>
              <li>
                <Link href="/categories" className="text-sm text-background/60 hover:text-background transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/products?sort=newest" className="text-sm text-background/60 hover:text-background transition-colors">
                  New Arrivals
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-background/35">Account</h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/account/orders" className="text-sm text-background/60 hover:text-background transition-colors">
                  My Orders
                </Link>
              </li>
              <li>
                <Link href="/account/wishlist" className="text-sm text-background/60 hover:text-background transition-colors">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link href="/sell" className="text-sm text-background/60 hover:text-background transition-colors">
                  Become a Seller
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-background/35">Contact</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5 text-sm text-background/55">
                <Phone className="h-3.5 w-3.5 text-background/30 mt-0.5 shrink-0" />
                <div>
                  <span className="block text-background/70">+977-1-4567890</span>
                  <span className="text-xs text-background/35">Sun-Fri, 10 AM - 6 PM NPT</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 text-sm text-background/55">
                <Mail className="h-3.5 w-3.5 text-background/30 mt-0.5 shrink-0" />
                <span>support@techaccessoriesnepal.com</span>
              </li>
              <li className="flex items-start gap-2.5 text-sm text-background/55">
                <MapPin className="h-3.5 w-3.5 text-background/30 mt-0.5 shrink-0" />
                <span>Kathmandu, Nepal</span>
              </li>
            </ul>

            <div className="pt-2">
              <p className="text-xs font-medium text-background/30 mb-2 uppercase tracking-wider">We accept</p>
              <div className="flex items-center gap-3 text-xs text-background/45">
                <span className="px-2 py-1 rounded bg-background/10">COD</span>
                <span className="px-2 py-1 rounded bg-background/10">eSewa</span>
                <span className="px-2 py-1 rounded bg-background/10">Khalti</span>
                <span className="px-2 py-1 rounded bg-background/10">Bank Transfer</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-background/10 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-background/30">
            &copy; {new Date().getFullYear()} Tech Accessories Nepal. All rights reserved.
          </p>
          <div className="flex gap-5">
            <Link href="/about" className="text-xs text-background/30 hover:text-background/50 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/about" className="text-xs text-background/30 hover:text-background/50 transition-colors">
              Terms of Service
            </Link>
            <Link href="/about" className="text-xs text-background/30 hover:text-background/50 transition-colors">
              Return Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
