import Link from "next/link"
import { Mail, Phone, MapPin } from "lucide-react"
import { NewsletterForm } from "@/components/layout/newsletter-form"

const SHOP_LINKS = [
  { label: "All Products", href: "/products" },
  { label: "Featured", href: "/featured" },
  { label: "Categories", href: "/categories" },
  { label: "New Arrivals", href: "/products?sort=newest" },
  { label: "Deals", href: "/products?sort=discount" },
]

const ACCOUNT_LINKS = [
  { label: "My Orders", href: "/account/orders" },
  { label: "Wishlist", href: "/account/wishlist" },
  { label: "My Account", href: "/account" },
  { label: "Become a Seller", href: "/sell" },
]

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Journal", href: "/blog" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Returns & Exchanges", href: "/returns" },
]

export function Footer() {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        {/* Main footer grid with improved hierarchy */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pt-16 pb-14">

          {/* Brand col with enhanced presentation */}
          <div className="col-span-2 lg:col-span-4 space-y-6">
            <Link href="/" aria-label="Tech Accessories Nepal, home" className="inline-block">
              <img
                src="/logo-mark.png"
                alt="Tech Accessories Nepal"
                className="h-11 w-auto object-contain hover:opacity-80 transition-opacity"
              />
            </Link>
            <p className="text-[0.875rem] text-[var(--ink-2)] leading-relaxed max-w-sm">
              Premium tech accessories from verified distributors. Delivered across Nepal
              with authentic manufacturer warranty.
            </p>

            {/* Contact with refined styling */}
            <ul className="flex flex-col gap-3.5 pt-2">
              <li className="flex items-start gap-3 group">
                <Phone className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] mt-0.5 shrink-0 transition-colors" />
                <div>
                  <a href="tel:+97714567890" className="text-[0.875rem] font-semibold text-[var(--ink)] hover:text-[var(--signal-ink)] transition-colors">
                    +977-1-4567890
                  </a>
                  <span className="block text-[0.75rem] text-[var(--ink-3)] mt-0.5">Sun–Fri, 10 AM–6 PM NPT</span>
                </div>
              </li>
              <li className="flex items-center gap-3 group">
                <Mail className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] shrink-0 transition-colors" />
                <a href="mailto:support@techaccessoriesnepal.com" className="text-[0.75rem] text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
                  support@techaccessoriesnepal.com
                </a>
              </li>
              <li className="flex items-center gap-3 group">
                <MapPin className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] shrink-0 transition-colors" />
                <span className="text-[0.75rem] text-[var(--ink-2)]">Kathmandu, Nepal</span>
              </li>
            </ul>
          </div>

          {/* Shop col */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="t-label text-[var(--ink)]">Shop</h3>
            <ul className="flex flex-col gap-2.5">
              {SHOP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="t-meta hover:text-[var(--ink)] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account col */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="t-label text-[var(--ink)]">Account</h3>
            <ul className="flex flex-col gap-2.5">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="t-meta hover:text-[var(--ink)] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company col */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="t-label text-[var(--ink)]">Company</h3>
            <ul className="flex flex-col gap-2.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="t-meta hover:text-[var(--ink)] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter col */}
          <div className="col-span-2 lg:col-span-2 space-y-4">
            <h3 className="t-label text-[var(--ink)]">Stay updated</h3>
            <p className="t-meta">New arrivals and deals, direct to your inbox.</p>
            <NewsletterForm />
          </div>

        </div>

        {/* Bottom bar */}
        <div className="border-t border-[var(--rule)] py-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="t-meta order-2 sm:order-1">
            &copy; {new Date().getFullYear()} Tech Accessories Nepal. All rights reserved.
          </p>

          {/* Payment methods — text chips, no icons needed */}
          <div className="flex items-center gap-3 order-1 sm:order-2 flex-wrap justify-center sm:justify-end">
            {["COD", "eSewa", "Khalti", "Bank Transfer"].map((method) => (
              <span
                key={method}
                className="px-2 py-0.5 border border-[var(--rule)] text-[0.6875rem] font-medium text-[var(--ink-3)] uppercase tracking-wide"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
