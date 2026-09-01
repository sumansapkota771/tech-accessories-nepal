import Link from "next/link"

/**
 * Client-safe footer fallback for error and client-only pages.
 * The real footer is server-rendered from CMS content.
 */
export function FooterStatic() {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="t-meta">
            &copy; {new Date().getFullYear()} Tech Accessories Nepal. All rights reserved.
          </p>
          <nav className="flex items-center gap-5">
            <Link href="/products" className="t-meta hover:text-[var(--ink)] transition-colors">Shop</Link>
            <Link href="/about" className="t-meta hover:text-[var(--ink)] transition-colors">About</Link>
            <Link href="/privacy" className="t-meta hover:text-[var(--ink)] transition-colors">Privacy</Link>
            <Link href="/terms" className="t-meta hover:text-[var(--ink)] transition-colors">Terms</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}