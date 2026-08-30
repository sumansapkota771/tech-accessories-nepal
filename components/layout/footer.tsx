import Link from "next/link"
import { Mail, Phone, MapPin } from "lucide-react"

export function Footer() {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--paper-sunk)] pt-16 pb-8">
      <div className="shell">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-16">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-6">
            <Link href="/" className="flex items-center" aria-label="Tech Accessories Nepal, home">
              <img src="/logo-mark.png" alt="Tech Accessories Nepal" className="h-10 w-auto object-contain" />
            </Link>
            <p className="t-body max-w-sm">
              Premium tech accessories from trusted brands. Fast delivery across Nepal and dedicated customer support.
            </p>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-5">
            <h3 className="t-label text-[var(--ink)]">Shop</h3>
            <ul className="space-y-3">
              <li><Link href="/products" className="t-meta hover:text-[var(--ink)] transition-colors">All Products</Link></li>
              <li><Link href="/featured" className="t-meta hover:text-[var(--ink)] transition-colors">Featured</Link></li>
              <li><Link href="/categories" className="t-meta hover:text-[var(--ink)] transition-colors">Categories</Link></li>
              <li><Link href="/products?sort=newest" className="t-meta hover:text-[var(--ink)] transition-colors">New Arrivals</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2 space-y-5">
            <h3 className="t-label text-[var(--ink)]">Account</h3>
            <ul className="space-y-3">
              <li><Link href="/account/orders" className="t-meta hover:text-[var(--ink)] transition-colors">My Orders</Link></li>
              <li><Link href="/account/wishlist" className="t-meta hover:text-[var(--ink)] transition-colors">Wishlist</Link></li>
              <li><Link href="/sell" className="t-meta hover:text-[var(--ink)] transition-colors">Become a Seller</Link></li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div className="lg:col-span-4 space-y-5">
            <h3 className="t-label text-[var(--ink)]">Support</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-[var(--ink-3)] mt-0.5 shrink-0" />
                <div className="flex flex-col">
                  <span className="t-body font-medium text-[var(--ink)]">+977-1-4567890</span>
                  <span className="t-meta">Sun-Fri, 10 AM - 6 PM NPT</span>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[var(--ink-3)] shrink-0" />
                <span className="t-meta">support@techaccessoriesnepal.com</span>
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[var(--ink-3)] shrink-0" />
                <span className="t-meta">Kathmandu, Nepal</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-[var(--rule)] pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
            <span>COD</span>
            <span>·</span>
            <span>eSewa</span>
            <span>·</span>
            <span>Khalti</span>
            <span>·</span>
            <span>Bank Transfer</span>
          </div>
          
          <p className="t-meta">
            &copy; {new Date().getFullYear()} Tech Accessories Nepal. All rights reserved.
          </p>
          
          <div className="flex gap-6">
            <Link href="/privacy" className="t-meta hover:text-[var(--ink)] transition-colors">Privacy</Link>
            <Link href="/terms" className="t-meta hover:text-[var(--ink)] transition-colors">Terms</Link>
            <Link href="/returns" className="t-meta hover:text-[var(--ink)] transition-colors">Returns</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
