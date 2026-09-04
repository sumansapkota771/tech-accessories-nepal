import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader as Header } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { Breadcrumbs } from "@/components/ui/breadcrumb"
import { ProductCard } from "@/components/ui/product-card"
import { BuildProjectButton } from "@/components/student-maker/build-project-button"
import { getCategorySummaries, getMakerProjects, getActiveProducts } from "@/lib/catalog"
import { getBreadcrumbSchema, JsonLdScript } from "@/lib/seo/structured-data"
import { getCanonicalUrl } from "@/lib/seo/canonical"
import type { Product } from "@/lib/types"
import { formatNPR } from "@/lib/currency"
import { Cpu, CircuitBoard, GraduationCap, MapPin, Package, Wrench } from "lucide-react"

export const metadata: Metadata = {
  title: "Student & Maker — Electronics & STEM Hub",
  description:
    "Electronics components, robotics kit parts, prototyping tools and help for stuudent projects — a dedicated hub for classrooms, labs and workshops across Nepal.",
  alternates: { canonical: getCanonicalUrl("/student-maker") },
}

export const revalidate = 300

const PILLARS = [
  {
    icon: GraduationCap,
    title: "For students",
    body: "Project-ready components that match Nepal's school and college syllabi — from basic circuits to microcontroller builds.",
  },
  {
    icon: CircuitBoard,
    title: "For makers",
    body: "Prototyping parts, sensors and modules you can experiment with safely, without searching a dusty bazaar stall-by-stall.",
  },
  {
    icon: Wrench,
    title: "For the build",
    body: "Every part we list is tested before it ships, so your evenings go to building — not debugging accessories.",
  },
]

export default async function StudentMakerPage() {
  const [categories, projects, products] = await Promise.all([
    getCategorySummaries(),
    getMakerProjects(),
    getActiveProducts(),
  ])

  const makerCats = categories.filter((c) => c.is_maker)
  const makerProductIds = new Set(
    products.filter((p) => p.category_id && makerCats.some((c) => c.id === p.category_id)).map((p) => p.id),
  )
  const projectProductIds = new Set(projects.flatMap((p) => p.component_product_ids ?? []))
  const featuredProducts = products.filter((p) => makerProductIds.has(p.id) || projectProductIds.has(p.id)).slice(0, 8)
  const explorableCategories = makerCats.length > 0 ? makerCats : categories.filter((c) => c.product_count > 0).slice(0, 6)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <Header />
      <JsonLdScript
        data={getBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Student & Maker", url: "/student-maker" },
        ])}
      />
      <main className="flex-1">
        <div className="shell py-12 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Student & Maker" }]} />
        </div>

        {/* 1. Hero — editorial, with a build-first tone */}
        <section className="shell pb-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-7 space-y-6">
              <p className="t-label text-[var(--secondary)] uppercase tracking-widest">Build · Experiment · Learn</p>
              <h1 className="font-display text-[clamp(2.25rem,6vw,4rem)] font-bold tracking-[-0.04em] leading-[1.02] text-[var(--ink)]">
                Student &amp; Maker
              </h1>
              <p className="text-[var(--ink-2)] text-[clamp(1rem,1.5vw,1.25rem)] leading-relaxed max-w-xl">
                One place for the electronics, robotics and STEM parts behind every great school project and weekend
                build — sourced, tested and delivered across Nepal.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href={explorableCategories[0] ? `/categories/${explorableCategories[0].id}` : "/products"}
                  className="inline-flex items-center justify-center gap-2 bg-[var(--ink)] text-[var(--paper)] px-6 py-3 font-semibold hover:bg-[var(--signal)] hover:text-white transition-colors"
                >
                  Shop the hub
                </Link>
                <Link
                  href="#projects"
                  className="inline-flex items-center justify-center gap-2 border border-[var(--rule-strong)] px-6 py-3 font-medium text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors"
                >
                  Browse projects
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Robotics", icon: Cpu },
                  { label: "Electronics", icon: CircuitBoard },
                ].map(({ label, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center justify-center gap-3 aspect-square border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 text-center"
                  >
                    <Icon className="h-9 w-9 text-[var(--secondary)]" strokeWidth={1.25} />
                    <span className="font-display text-xl font-bold text-[var(--ink)]">{label}</span>
                    <span className="t-meta text-[var(--ink-3)]">Coming this season</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Pillars */}
        <section className="border-y border-[var(--rule)] bg-[var(--paper-sunk)]">
          <div className="shell py-16">
            <div className="grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar) => (
                <div key={pillar.title} className="flex flex-col gap-3">
                  <pillar.icon className="h-6 w-6 text-[var(--signal-ink)]" strokeWidth={1.5} />
                  <h2 className="font-display text-xl font-bold text-[var(--ink)]">{pillar.title}</h2>
                  <p className="t-body text-sm text-[var(--ink-2)]">{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Categories / what's here */}
        <section className="shell py-16">
          <div className="mb-8">
            <p className="t-label text-[var(--secondary)] uppercase tracking-widest mb-2">What&apos;s in the hub</p>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink)]">Browse the shelf</h2>
          </div>

          {explorableCategories.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {explorableCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.id}`}
                  className="group flex items-center justify-between gap-4 border border-[var(--rule)] bg-[var(--paper-sunk)] px-5 py-4 hover:border-[var(--signal)]/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors">
                      {cat.name}
                    </p>
                    {cat.maker_group && (
                      <p className="t-meta text-[var(--ink-3)]">{cat.maker_group}</p>
                    )}
                  </div>
                  <span className="t-meta text-[var(--ink-3)] tabular-nums shrink-0">{cat.product_count}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-14 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">The maker shelf is being assembled</p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto mb-6">
                Dedicated robotics, electronics and STEM categories are being added. Every existing product ships now —
                start with the full catalogue.
              </p>
              <Link
                href="/products"
                className="inline-flex items-center px-5 py-2.5 bg-[var(--ink)] text-[var(--paper)] font-semibold hover:bg-[var(--signal)] hover:text-white transition-colors"
              >
                Shop all products
              </Link>
            </div>
          )}
        </section>

        {/* 4. Featured maker-tagged products */}
        {featuredProducts.length > 0 && (
          <section className="border-y border-[var(--rule)] bg-[var(--paper-sunk)]">
            <div className="shell py-16">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="t-label text-[var(--secondary)] uppercase tracking-widest mb-2">Featured for builders</p>
                  <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                    Parts that ship today
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="t-label text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors shrink-0"
                >
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-4">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} className="h-full" />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Projects */}
        <section id="projects" className="shell py-16">
          <div className="mb-8">
            <p className="t-label text-[var(--secondary)] uppercase tracking-widest mb-2">Build together</p>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink)]">Project builds</h2>
          </div>

          {projects.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => {
                const partProducts = (project.component_product_ids ?? [])
                  .map((id) => products.find((p) => p.id === id))
                  .filter((p: Product | undefined): p is Product => Boolean(p))
                const budget = partProducts.reduce((sum, p) => sum + p.price, 0)
                return (
                  <div
                    key={project.id}
                    className="group flex flex-col gap-3 border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 hover:border-[var(--secondary)]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="t-label text-[var(--secondary)] uppercase tracking-widest">{project.difficulty}</span>
                      <Package className="h-5 w-5 text-[var(--ink-3)]" strokeWidth={1.5} />
                    </div>
                    <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--signal-ink)] transition-colors">
                      {project.title}
                    </h2>
                    {project.subtitle && <p className="t-body text-sm text-[var(--ink-2)]">{project.subtitle}</p>}
                    {project.skill_tags && project.skill_tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {project.skill_tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="t-meta px-2 py-0.5 rounded-full bg-[var(--signal-wash)] text-[var(--signal-ink)]">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3 mt-auto pt-4 border-t border-[var(--rule)]">
                      {budget > 0 && (
                        <p className="t-meta text-[var(--ink-3)]">
                          <span className="font-semibold text-[var(--ink)]">{formatNPR(budget)}</span>{" "}
                          · {partProducts.length} part{partProducts.length === 1 ? "" : "s"}
                        </p>
                      )}
                      <BuildProjectButton lines={partProducts.map((p) => ({ id: p.id, name: p.name }))} className="ml-auto" />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--paper-sunk)] px-6 py-14 text-center">
              <p className="font-display text-2xl font-bold text-[var(--ink)] mb-2">First build coming soon</p>
              <p className="t-body text-[var(--ink-2)] max-w-md mx-auto">
                Step-by-step starter projects with full parts lists are in the workshop. Check back, or tell us what you
                want to build.
              </p>
            </div>
          )}
        </section>

        {/* 6. Institutions + delivery */}
        <section className="border-t border-[var(--rule)] bg-[var(--ink)] text-[var(--paper)]">
          <div className="shell py-16 grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="t-label text-[var(--secondary)] uppercase tracking-widest">Schools, labs &amp; workshops</p>
              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] leading-tight">
                Need ten of the same part?
              </h2>
              <p className="text-[var(--paper)]/70 leading-relaxed max-w-lg">
                We help classrooms and making spaces order consistently — same parts, same quality, delivered through
                the same nationwide network as every other TAN order.
              </p>
            </div>
            <div className="lg:col-span-5 grid gap-3">
              {[
                { icon: MapPin, label: "Delivered everywhere", body: "Cash on delivery, all 77 districts." },
                { icon: Package, label: "Bulk orders supported", body: "Place one order for the whole class." },
              ].map(({ icon: Icon, label, body }) => (
                <div key={label} className="flex items-center gap-4 border border-[var(--paper)]/15 p-4">
                  <Icon className="h-6 w-6 text-[var(--secondary)] shrink-0" strokeWidth={1.5} />
                  <div>
                    <p className="font-semibold text-[var(--paper)]">{label}</p>
                    <p className="t-meta text-[var(--paper)]/60">{body}</p>
                  </div>
                </div>
              ))}
              <Link
                href="/products"
                className="inline-flex items-center justify-center mt-2 bg-[var(--paper)] text-[var(--ink)] px-6 py-3 font-semibold hover:bg-[var(--secondary)] hover:text-white transition-colors"
              >
                Start an order
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}