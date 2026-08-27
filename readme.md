# Tech Accessories Nepal

A multi-vendor e-commerce marketplace for Nepal, built on Next.js 14 (App Router) and Supabase.
One cart splits into per-vendor suborders, each carrying its own commission, delivery charge and
lifecycle. Sellers onboard through a gated application with document verification; admins run
catalogue QC, vendor lifecycle, payouts and a full audit trail.

| | |
|---|---|
| **Stack** | Next.js 14.2.16 · React 18 · TypeScript · Tailwind v4 · Supabase |
| **Page routes** | 30 |
| **Components** | 103 (26 Radix-based UI primitives) |
| **Server actions** | 52 across 9 modules |
| **Data entities** | 32 typed interfaces · 25 status unions |
| **Validation** | 30 Zod schemas |
| **Dashboards** | 14 admin tabs · 10 vendor tabs |

---

## Contents

- [Feature map](#feature-map)
  - [1. Storefront & discovery](#1-storefront--discovery)
  - [2. Product experience](#2-product-experience)
  - [3. Cart, checkout & orders](#3-cart-checkout--orders)
  - [4. Accounts & auth](#4-accounts--auth)
  - [5. Vendor platform](#5-vendor-platform)
  - [6. Admin console](#6-admin-console)
  - [7. Blog & content CMS](#7-blog--content-cms)
  - [8. SEO & metadata](#8-seo--metadata)
  - [9. Design system & accessibility](#9-design-system--accessibility)
  - [10. Platform & data](#10-platform--data)
- [Unfinished edges](#unfinished-edges)
- [Route reference](#route-reference)
- [Getting started](#getting-started)
- [Project structure](#project-structure)

---

# Feature map

Roles used below: **Public** (no sign-in) · **Shopper** (signed-in buyer) · **Vendor** (approved
seller) · **Admin** (platform staff).

---

## 1. Storefront & discovery

`Public`

### Home page composition

Eight composed sections, each independently queried:

- **Hero** — "Built for Nepal" positioning
- **Featured products**, **Best sellers**, **New arrivals**, **Deals & offers** — four separate product rails
- **Shop by category** grid
- **Blog teaser** pulling the latest published articles
- **Why choose us** — genuine products, fast delivery, dedicated support, flexible payments (COD / eSewa / Khalti / bank transfer), competitive prices

### Header & footer

- Desktop nav plus a mobile **Sheet drawer** with its own search field
- **Cart badge** with live item count and an accessible label (`Shopping cart with N items`)
- **Wishlist** shortcut that routes signed-out visitors to login
- **Role-aware account menu** — shows Vendor Dashboard, "Become a Seller", or Admin Dashboard based on the profile role
- Footer with Shop / Account / Contact columns, **newsletter signup**, payment methods and business hours

### Catalogue browsing — `/products`

- **Filters:** price min/max, multi-select categories, in-stock only, featured only — with an active-filter counter and clear-all reset
- **Sort:** newest, most popular, highest rated, price low→high, price high→low, name A→Z
- **Pagination** that resets on every filter or sort change
- Loading skeletons and an empty state
- Filters collapse into a mobile sheet on small screens

### Other discovery surfaces

| Route | What it does |
|---|---|
| `/categories`, `/categories/[id]` | Nested categories via `parent_id`, with `sort_order` and per-category meta title/description |
| `/featured` | Curated product grid |
| `/store/[slug]` | Per-vendor storefront with banner, logo, product grid and an aggregated seller rating computed across their catalogue |
| `/search` | **Unified search** across products (name, description, brand) and blog posts (title, excerpt), with a result count in an `aria-live` region |

---

## 2. Product experience

`Public` `Shopper`

### Detail page — `/products/[id]`

- **Image gallery with hover zoom** — cursor position drives `transform-origin`
- **Badge system:** discount percentage, condition (new / refurbished / used), "New", low-stock warning, out-of-stock
- Brand, SKU, warranty, variants and delivery info surfaced from the product record
- **Quantity selector** capped at the lower of 10 and available stock; live "N in stock" readout
- Add to cart with an **upsert** that merges into an existing cart line, plus a wishlist toggle
- **Mobile sticky add-to-cart bar** that appears only when stock is available
- Tabs: **Specifications** · **Reviews** · **Shipping** (Nepal-specific delivery times and payment methods)
- **Related products** rail

### Ratings & reviews

- **Aggregate rating** with a star-by-star distribution bar chart
- Write, **edit** and delete your own review; edits stamped with `edited_at`
- **Review photos** — multiple images per review
- Sort by newest, oldest, highest, lowest, most helpful
- **Seller replies** rendered inline under the review
- **Report a review** — 8 reasons (spam, inappropriate, fake, offensive, fraud, irrelevant, personal info, other) with an optional description; reports route to admin moderation
- Moderation flags on every review: `is_flagged`, `is_hidden`

---

## 3. Cart, checkout & orders

`Shopper`

The most substantial piece of domain logic in the codebase.

### Cart & promotions

- Line items with quantity update and remove, a running summary, an empty state and a loading skeleton
- **Promo code validation** at `POST /api/promos/validate` — percentage or fixed-amount discounts, minimum order amount, max-uses ceiling, expiry date, optional vendor scoping
- Discounts are hard-capped at **50%** regardless of type

### Checkout

- Shipping address form: full name, phone, address, city, postal code, order notes
- **Delivery method:** Standard · Express (Rs. 250) · Self-pickup from seller
- **Payment method:** Cash on Delivery. Online payment renders but is *disabled*.
- Terms acceptance covering multi-seller delivery timelines
- Every submission is Zod-validated server-side before an order is written

### Per-vendor shipping resolution

Shipping is computed per vendor group, falling through three tiers:

```
vendor free-delivery threshold met  →  Rs. 0
      ↓ (not met)
vendor's own delivery charge
      ↓ (not set)
platform default: free ≥ Rs. 5,000, else Rs. 150
```

### Order lifecycle

Guarded transition maps mean a status can only ever move to a declared next step
(`lib/order-transitions.ts`).

**Master order — 9 states**

```
pending → confirmed → processing → partially_shipped → shipped
        → partially_delivered → delivered → completed
                                          (cancelled)
```

**Vendor suborder — 7 states**

```
pending → accepted → processing → ready_for_delivery → out_for_delivery → delivered
                                                                        (cancelled)
```

### Order tracking — `/orders/[id]`

- **Status stepper** plus a full `order_events` timeline recording every transition, actor and note
- Items grouped by suborder so a shopper sees which seller ships what, with per-suborder tracking numbers
- **Cancel order** — permitted only while pending or confirmed
- **Reorder items** — one-click re-add to cart from a delivered or completed order
- Payment status tracked separately: pending, paid, failed, refunded

---

## 4. Accounts & auth

`Public` `Shopper`

### Authentication

- Supabase Auth: sign-up, login, **email verification**, forgot password, and an auth-code error page
- OAuth callback at `/auth/callback` with a **redirect whitelist** — blocks protocol-relative and absolute-URL open redirects
- Session refresh in middleware on every request
- Three roles: `user`, `vendor`, `admin`

### Route protection (`middleware.ts`)

| Path prefix | Requirement | On failure |
|---|---|---|
| `/admin` | Signed in + `admin` role | → login, or → home if wrong role |
| `/vendor` | Signed in + `vendor` role | → login / home. `/vendor/onboarding` is exempt so any user can apply |
| `/account` | Signed in | → login |
| `/checkout` | Signed in | → login |

### Account area

- **Overview** dashboard
- **My orders** — full history with status
- **Profile settings** — name, phone, address
- **Wishlist** — toggleable from any product card, with a header counter
- **My reviews** — everything you've written, editable in place

---

## 5. Vendor platform

`Vendor`

A complete seller-side product: gated application, ten-tab dashboard, document verification,
wallet, and a reputation score computed from real order and review data.

### Onboarding — 6-step wizard with progress bar

```
1 Personal info → 2 Store info → 3 Business address
                → 4 Tax & documents → 5 Delivery setup → 6 Review & submit
```

- Store URL slug **auto-generated** from the store name, editable
- PAN and VAT document upload — PDF, JPG, PNG
- Per-step validation that blocks advancing on a bad field
- Application status page while under review, with the rejection reason surfaced if declined

### Vendor account states — 7

`pending` · `under_review` · `approved` · `rejected` · `suspended` · `blocked` · `expired`

### Dashboard — 10 tabs

| Tab | What it does |
|---|---|
| **Overview** | Headline stat cards |
| **Analytics** | Sales and performance charts |
| **Products** | Create/edit listings, save as draft, submit for QC, status badges, low-stock warnings against a per-product threshold, variants, multi-image upload |
| **Orders** | Suborder queue with the guarded status advance actions |
| **Reviews** | Read customer reviews and post seller replies |
| **Documents** | Upload PAN / VAT / business registration; per-document approve or reject with reason; overall verification rollup (unverified → partial → verified) |
| **Delivery** | Delivery areas, delivery charge, estimated delivery time, free-delivery threshold, self-delivery confirmation |
| **Earnings** | Wallet balance, total earned, total withdrawn, total commission paid; financial ledger; payout requests with a payment method |
| **Notifications** | Six notification types (info, order, product, review, payment, system) with read state and deep links |
| **Store settings** | Name, description, logo, banner, contact details |

### Reputation & requests

- Auto-calculated per vendor: **average rating, review count, fulfillment rate, cancellation rate**, and a composite **reputation score** with a last-updated timestamp
- **Category requests** — a vendor can propose a new category with a parent and description; admins approve (which creates the category) or reject with a reason

---

## 6. Admin console

`Admin`

### The 14 tabs

| Tab | What it does |
|---|---|
| **Overview** | Platform-wide stat cards |
| **Analytics** | 30-day revenue area chart, orders-by-status bars, top vendors by revenue (horizontal bars) — Recharts |
| **Products** | Full catalogue admin, edit and force status changes |
| **Quality Control** | QC queue split by pending / changes-requested / rejected, with **Approve & Publish**, **Request Changes**, **Reject** plus reviewer notes |
| **Categories** | Create, edit, delete; review vendor category requests |
| **Vendors** | Filter by all 7 statuses; approve, reject with reason, suspend, block; **edit commission rate per vendor**; create a vendor from an existing user account, skipping onboarding; drill into a vendor detail view |
| **Orders** | Master-order administration and status advancement |
| **Reviews** | Moderation queue — hide, flag, resolve reports, with report counts per review |
| **Finance** | Payout approve/reject queue, commission rules, seller fees, seller promotions |
| **Users** | Role changes and account suspension |
| **Audit Logs** | Filter by action and entity type, free-text search, pagination, colour-coded action families |
| **Blog** | Full CMS — see [section 7](#7-blog--content-cms) |
| **SEO** | Standalone SEO scoring tool for arbitrary content |
| **Settings** | Platform settings including commission defaults |

### Money model

- **Commission rules** — percentage, fixed or tiered, with min/max amount bands, optional category scoping, a default rule and an active flag
- **Seller promotions** — trial, campaign or custom promotional commission rates with start and end dates
- **Seller fees** — commission, listing, shipping, promotion, other
- **Payouts** — 6 states (pending, approved, processing, completed, failed, cancelled) with processor identity and reference
- **Financial ledger** — every sale, commission, refund, payout, adjustment and reversal written with a running balance

### Audit trail

- **30 tracked action types** across vendor, product, category, review, order, suborder, payout, wallet, financial and admin entities
- Each entry records actor id, email and role; the action; entity type and id; old and new values as JSON; metadata; and IP address
- Covers the sensitive paths: commission changes, wallet credits and debits, financial reversals, admin role changes, admin bootstrap

> **One-time admin bootstrap** at `/admin/setup` creates the first admin account. It self-disables
> permanently the moment any admin exists — a second visit redirects straight to the dashboard.

---

## 7. Blog & content CMS

`Public` `Admin`

### Public reading surfaces

- `/blog` index with cards, `/blog/[slug]` article, `/blog/category/[slug]` archive
- Article renderer, sidebar, reading time and a view counter incremented per read
- Blog teaser section on the home page
- Posts are searchable from site-wide search alongside products

### Block editor — 7 block types

- **Paragraph**, **Heading** (H2 or H3), **Quote**, **Divider**
- **Image** — source, alt text, caption, with a live preview
- **Callout** — info, warning or tip styling
- **Product embed** — drop a live product into an article
- Blocks reorder up/down and delete, each control keyboard-labelled

### Publishing workflow

```
draft → in_review → scheduled → published → archived
```

- **Autosave** while editing
- **Scheduled publishing** via `scheduled_at`; public queries filter on `published_at <= now()`
- Category manager with per-category meta title and description
- **Media library** — add by URL, drag-and-drop upload, browse the existing image library
- Authors with slug, bio and avatar

### Live SEO panel — scored out of 100

| Category | Weight |
|---|---:|
| Technical | 25 |
| Content | 15 |
| Keywords | 15 |
| Readability | 15 |
| Links | 10 |
| Media | 10 |
| Metadata | 10 |

- Per-category progress bars plus a flat list of every specific issue found
- **Google search preview** and **social share card preview** rendered live as you type
- Editable meta title (70-char counter), meta description, URL slug and focus keyword

### Schema

- Four tables — `blog_authors`, `blog_categories`, `blog_posts`, `blog_post_categories` — with `updated_at` triggers and indexes on slug, status, published date and author
- Content stored as **JSONB block arrays**
- **RLS:** the public can read published posts, categories and authors; only admins can write

---

## 8. SEO & metadata

`Public`

### Structured data — 6 JSON-LD schemas

- **Organization** — contact point and postal address
- **WebSite** — including a `SearchAction` for the sitelinks search box
- **Product** — offers plus aggregate rating
- **BreadcrumbList**
- **Article** — author, publisher with image object, main entity page
- **LocalBusiness** — postal address, geo coordinates, opening hours specification

### Crawl & indexing

- **Dynamic sitemap** generated from the live database: static routes, every active approved product, every active category, every approved vendor store — each with `lastModified`, change frequency and priority. Falls back to static routes if the DB query fails.
- **robots.txt** disallowing `/admin`, `/account`, `/vendor`, `/api`, `/auth`, `/checkout`, `/cart`
- Googlebot directives for max image preview, video preview and snippet length
- Canonical URL helper and a title template (`%s | Tech Accessories Nepal`)
- Per-route `generateMetadata` on products, categories, stores, blog posts and search
- OpenGraph and Twitter summary-large-image defaults; keyword set targeting Nepal search terms
- **PWA manifest** — standalone display, 192px and 512px icons

---

## 9. Design system & accessibility

`Public`

### CATALOGUE — the design system

Ink on paper. Structure comes from hairline rules and the grid, never from boxes. Colour is
signal: the brand purple appears only where it carries meaning — primary action, active state,
focus, stock.

| Token group | Values |
|---|---|
| **Ground** | `--paper`, `--paper-sunk` (image fields, inset wells), `--paper-raised` |
| **Ink** | `--ink` (headlines, prices), `--ink-2` (body, 7.1:1), `--ink-3` (metadata, 4.6:1) |
| **Rules** | `--rule` hairline default, `--rule-strong` for emphasis and active underline |
| **Signal** | `--signal` brand purple `#93278F`, `--signal-ink` (readable as text), `--signal-wash` |
| **States** | `--positive`, `--caution`, `--critical` |
| **Type scale** | `--step-display` → `--step-meta`, all fluid `clamp()` |
| **Rhythm** | `--gutter`, `--shell` 1560px, `--measure` 68ch, `--band` section spacing |
| **Motion** | `--ease-out`, `--ease-in-out`, `--dur-fast` 180ms, `--dur` 420ms, `--dur-slow` 760ms |

- Tailwind v4 with an **OKLCH token system**, full light and dark palettes; shadcn token names are re-pointed so admin and vendor surfaces inherit the neutrals without restructuring
- **Archivo** as the display voice (self-hosted via `next/font/google`), Geist Sans/Mono for UI and data; `--font-display` falls back to Geist
- Theme switching via `next-themes` with system detection and no transition flash
- FontAwesome and Lucide icon sets; FontAwesome's runtime CSS injection is disabled to prevent an SSR icon flash
- The direction contract is emitted as a real HTML comment in `app/layout.tsx` so it survives the production build and can be audited in shipped markup

### Component library

- **26 Radix-based primitives** — dialog, dropdown, select, tabs, tooltip, sheet, scroll area, radio group, checkbox, table, toast and more
- Shared product card, wishlist button, image upload, chart wrapper, dashboard shell, stat card, order status stepper
- **State coverage:** skeletons for cart and products, empty states, `error.tsx`, `not-found.tsx`, route-level `loading.tsx`
- Dual toast systems — Radix Toast and Sonner

### Motion & accessibility

- **ScrollReveal** component driven by an IntersectionObserver hook — opacity and translate on entry, with per-element delay staggering
- **Skip-to-content** link in the root layout
- `aria-label` on every icon-only control; `aria-live` on search result counts; labelled main and mobile navigation landmarks; `id="main-content"` targets
- Vercel Analytics wired in the root layout

---

## 10. Platform & data

### Server-side surface

**52 server actions** across 9 modules:

| Module | Count | Notable actions |
|---|---:|---|
| `lib/actions/blog.ts` | 14 | create, update, publish, schedule, autosave, categories, view counter |
| `lib/actions/vendors.ts` | 7 | application, status, commission, delivery settings, documents, promotions |
| `lib/actions/reviews.ts` | 7 | create, edit, delete, report, reply, moderate, resolve report |
| `lib/actions/products.ts` | 6 | create, update, submit for QC, review QC, status, delete |
| `lib/actions/orders.ts` | 5 | advance suborder, advance master, timeline, cancel, reorder |
| `lib/actions/admin.ts` | 5 | role, suspend, create vendor for user, product admin, dashboard stats |
| `lib/actions/categories.ts` | 5 | request, review request, create, update, delete |
| `lib/actions/payouts.ts` | 2 | request, review |
| `lib/actions/checkout.ts` | 1 | place order (the vendor-split logic) |

- **30 Zod schemas** validating every mutation — auth, products, categories, vendor applications, shipping, orders, reviews, reports, replies, documents, QC, commission rules, promotions, payouts, blog posts and blocks, pagination
- Centralised auth helpers: `requireAuth`, `requireRole`, `requireAdmin`, `requireVendor`
- **32 typed data entities** and **25 status unions** in `lib/types.ts`

### File uploads

- Supabase Storage with a configurable bucket and folder
- **5 MB cap**, restricted to JPG, PNG, WEBP, GIF
- Paths namespaced per authenticated user; upload blocked when signed out
- Vendor documents additionally accept PDF, and record original filename, byte size and MIME type

---

# Unfinished edges

Four things visible in the UI but not fully backed.

1. **Online payment is disabled.** The radio option renders with a not-allowed cursor; Cash on
   Delivery is the only working method. eSewa and Khalti are named in marketing copy but there is
   no gateway integration.
2. **"Most helpful" review sort is inert.** The option is in the dropdown, but there is no
   helpfulness vote data — selecting it falls through to the unsorted list
   (`components/products/product-reviews.tsx`).
3. **Catalogue facets are narrower than the data model.** Products carry brand, condition and
   rating, but the filter panel only exposes price, category, in-stock and featured.
4. **Only the blog CMS migration is version-controlled.** `supabase/migrations/` holds one file.
   The commerce schema — profiles, vendors, products, orders, suborders, wallets, ledger, audit
   logs — exists in the live database but is not in the repo.

Also worth fixing: the dev server logs `dangerouslyAllowSVG is disabled` for every
`/placeholder.svg` request, so placeholder imagery does not render.

---

# Route reference

**Public**

```
/                       /products               /products/[id]
/categories             /categories/[id]        /featured
/search                 /store/[slug]           /about
/sell                   /blog                   /blog/[slug]
/blog/category/[slug]   /cart
```

**Auth**

```
/auth/login             /auth/sign-up           /auth/verify-email
/auth/forgot-password   /auth/callback          /auth/auth-code-error
```

**Shopper** (auth required)

```
/checkout               /orders/[id]            /account
/account/orders         /account/profile        /account/wishlist
/account/reviews
```

**Vendor**

```
/vendor                 /vendor/onboarding
```

**Admin**

```
/admin                  /admin/setup
```

**API & metadata**

```
POST /api/promos/validate
/sitemap.xml            /robots.txt             /manifest.webmanifest
```

---

# Getting started

### Prerequisites

- Node.js 18+
- pnpm
- A Supabase project

### Environment

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Install and run

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

```bash
pnpm build        # production build
pnpm start        # serve the build
pnpm lint         # next lint
```

### First-run setup

1. Apply `supabase/migrations/` to your Supabase project. **Note:** only the blog CMS migration is
   in the repo — the commerce schema must be provisioned separately.
2. Visit `/admin/setup` to create the first admin account. This route disables itself permanently
   once any admin exists.
3. Seed categories from the admin **Categories** tab, then approve a vendor so products can be
   listed.

---

# Project structure

```
app/
  (storefront)      home, products, categories, featured, search, store, about, sell
  account/          overview, orders, profile, wishlist, reviews
  admin/            dashboard + one-time setup
  vendor/           dashboard + onboarding
  auth/             login, sign-up, verify, forgot password, callback
  blog/             index, article, category archive
  cart/ checkout/ orders/
  api/promos/validate
  sitemap.ts  robots.ts  manifest.ts  error.tsx  not-found.tsx

components/
  layout/     header, footer, newsletter, skip-to-content
  sections/   the eight home-page sections
  products/   detail, grid, filters, sort, pagination, reviews, related
  cart/ checkout/ orders/ account/
  vendor/     10 dashboard tabs
  admin/      14 dashboard tabs + blog CMS + SEO tools
  blog/       card, sidebar, article renderer
  ui/         26 Radix-based primitives

lib/
  actions/    52 server actions across 9 modules
  supabase/   browser, server and middleware clients
  seo/        structured data, canonical URLs, score analyzer
  types.ts    32 entities, 25 status unions
  validation.ts   30 Zod schemas
  auth.ts  audit.ts  order-transitions.ts  order-utils.ts

supabase/migrations/    blog CMS schema with RLS
```

---

*Design brief and session history live in `MASTER-PROMPT.md` and `AGENTS.md`.*
