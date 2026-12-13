import Image from "next/image"
import Link from "next/link"

/** Logo mark with the shop's name, so the brand is readable and not just drawn. */
export function BrandLockup({ priority = false }: { priority?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Tech Accessories Nepal, home">
      {/* The white tile keeps both logo colours legible on navy and in dark mode. */}
      <span className="grid size-10 place-items-center rounded-lg bg-white ring-1 ring-black/5">
        <Image src="/logo-mark.png" alt="" width={36} height={36} priority={priority} className="size-8 object-contain" />
      </span>
      <span className="font-display leading-none">
        <span className="block text-[0.9375rem] font-bold tracking-[-0.02em] text-[var(--ink)]">Tech Accessories</span>
        <span className="mt-1 block text-[0.6875rem] font-bold tracking-[0.34em] text-[var(--brand-blue-ink)]">NEPAL</span>
      </span>
    </Link>
  )
}
