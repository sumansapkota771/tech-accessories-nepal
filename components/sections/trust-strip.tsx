export function TrustStrip() {
  const items = [
    { label: "Cash on Delivery", detail: "Nationwide" },
    { label: "eSewa & Khalti", detail: "Instant payment" },
    { label: "7-Day Returns", detail: "Hassle-free" },
    { label: "Authentic Products", detail: "Verified sourcing" },
    { label: "Kathmandu Support", detail: "Sun–Fri, 10–6 NPT" },
  ]

  return (
    <section className="border-y border-[var(--rule)] bg-[var(--paper-sunk)]">
      <div className="shell">
        <dl className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-5">
          {items.map((item, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              <dt className="text-[0.8125rem] font-semibold text-[var(--ink)] tracking-[-0.008em]">
                {item.label}
              </dt>
              <dd className="t-meta">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
