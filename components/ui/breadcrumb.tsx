import Link from "next/link"

export interface BreadcrumbItem {
  label: string
  href?: string
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const crumbs = items.filter((item) => item.label.trim().length > 0)

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${process.env.NEXT_PUBLIC_SITE_URL || "https://techaccessories.com.np"}${item.href}` } : {}),
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="t-meta text-[var(--ink-3)] flex items-center flex-wrap gap-2" aria-label="Breadcrumb">
        {crumbs.map((item, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
              {index > 0 && <span className="text-[var(--rule-strong)]" aria-hidden>/</span>}
              {item.href && !isLast ? (
                <Link href={item.href} className="hover:text-[var(--ink)] transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? "text-[var(--ink)] font-semibold" : undefined}>{item.label}</span>
              )}
            </span>
          )
        })}
      </nav>
    </>
  )
}