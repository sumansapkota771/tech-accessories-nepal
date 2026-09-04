import Link from "next/link"
import Image from "next/image"
import { Mail, Phone, MapPin } from "lucide-react"
import { NewsletterForm } from "@/components/layout/newsletter-form"
import { getFooterContent } from "@/lib/site-content"

export async function Footer() {
  const content = await getFooterContent()

  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        {/* Main footer grid with improved hierarchy */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pt-16 pb-14">

          {/* Brand col with enhanced presentation */}
          <div className="col-span-2 lg:col-span-4 space-y-6">
            <Link href="/" aria-label="Tech Accessories Nepal, home" className="inline-block">
              <Image
                src="/logo-mark.png"
                alt="Tech Accessories Nepal"
                width={44}
                height={44}
                className="h-11 w-auto object-contain hover:opacity-80 transition-opacity"
              />
            </Link>
            <p className="text-[0.875rem] text-[var(--ink-2)] leading-relaxed max-w-sm">
              {content.brand_blurb}
            </p>

            {/* Contact with refined styling */}
            <ul className="flex flex-col gap-3.5 pt-2">
              <li className="flex items-start gap-3 group">
                <Phone className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] mt-0.5 shrink-0 transition-colors" />
                <div>
                  <a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className="text-[0.875rem] font-semibold text-[var(--ink)] hover:text-[var(--signal-ink)] transition-colors">
                    {content.contact.phone}
                  </a>
                  <span className="block text-[0.75rem] text-[var(--ink-3)] mt-0.5">{content.contact.phone_hours}</span>
                </div>
              </li>
              <li className="flex items-center gap-3 group">
                <Mail className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] shrink-0 transition-colors" />
                <a href={`mailto:${content.contact.email}`} className="text-[0.75rem] text-[var(--ink-2)] hover:text-[var(--signal-ink)] transition-colors">
                  {content.contact.email}
                </a>
              </li>
              <li className="flex items-center gap-3 group">
                <MapPin className="h-4 w-4 text-[var(--ink-3)] group-hover:text-[var(--signal-ink)] shrink-0 transition-colors" />
                <span className="text-[0.75rem] text-[var(--ink-2)]">{content.contact.address}</span>
              </li>
            </ul>
          </div>

          {/* Link columns */}
          {content.columns.map((col) => (
            <div key={col.title} className="lg:col-span-2 space-y-4">
              <h3 className="t-label text-[var(--ink)]">{col.title}</h3>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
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
          ))}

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
            {content.payment_methods.map((method) => (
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