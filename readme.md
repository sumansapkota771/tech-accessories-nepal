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
| **Dashboards** | 18 admin tabs · 10 vendor tabs |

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
- **Promo codes** — percentage or fixed-amount, minimum order amount, max-uses ceiling, expiry date, optional seller scoping. The database prices the cart (`quote_order`) and charges the same figures (`place_order`); the browser never sends an amount
- Discounts are capped at **50%**. A seller's code comes out of that seller's share; a platform code does not

### Checkout

- Shipping address form, with a picker for saved addresses
- **Delivery method:** Standard · Express (Rs. 250) · Self-pickup from seller
- **Payment method:** Cash on Delivery always. eSewa and Khalti appear only when their keys and `SUPABASE_SERVICE_ROLE_KEY` are set. **Neither gateway has been tested against its sandbox yet**
- A confirmed email address is required (checked in the database, not only in the page)
- Stock, prices, discounts and delivery charges are worked out inside one database transaction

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
                                          (cancelled) · returned → refunded
```

**Vendor suborder — 7 states**

```
pending → accepted → processing → ready_for_delivery → out_for_delivery → delivered
                                                                        (cancelled) · returned → refunded
```

### Order tracking — `/orders/[id]`

- **Status stepper** plus a full `order_events` timeline recording every transition, actor and note
- Items grouped by suborder so a shopper sees which seller ships what, with per-suborder tracking numbers
- **Cancel order** — permitted only while pending or confirmed; stock is restored on every cancellation path
- **Returns** — a buyer can request one within 7 days of delivery; an admin approves or rejects it and records the refund. Refunds are sent by hand; no gateway refund API is called
- **Pay now** — retry an unpaid online order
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
- **Profile settings** — name, phone, address, download my data, delete my account
- **Address book** and **notifications inbox** (with a header bell)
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
| **Orders** | Suborder queue with the guarded status advance actions, and a returns view |
| **Reviews** | Read customer reviews and post seller replies |
| **Documents** | Upload PAN / VAT / business registration; per-document approve or reject with reason; overall verification rollup (unverified → partial → verified) |
| **Delivery** | Delivery areas, delivery charge, estimated delivery time, free-delivery threshold, self-delivery confirmation |
| **Earnings** | Wallet balance, total earned, total withdrawn, total commission paid; financial ledger with CSV export; payout requests with a payment method |
| **Notifications** | Six notification types (info, order, product, review, payment, system) with read state and deep links |
| **Store settings** | Name, description, logo, banner, contact details |

### Reputation & requests

- Auto-calculated per vendor: **average rating, review count, fulfillment rate, cancellation rate**, and a composite **reputation score** with a last-updated timestamp
- **Category requests** — a vendor can propose a new category with a parent and description; admins approve (which creates the category) or reject with a reason

---

## 6. Admin console

`Admin`

### The 18 tabs

| Tab | What it does |
|---|---|
| **Overview** | Platform-wide stat cards |
| **Analytics** | 30-day revenue area chart, orders-by-status bars, top vendors by revenue (horizontal bars) — Recharts |
| **Products** | Full catalogue admin, edit and force status changes |
| **Quality Control** | QC queue split by pending / changes-requested / rejected, with **Approve & Publish**, **Request Changes**, **Reject** plus reviewer notes |
| **Categories** | Create, edit, delete; review vendor category requests |
| **Vendors** | Filter by all 7 statuses; approve, reject with reason, suspend, block; **edit commission rate per vendor**; create a vendor from an existing user account, skipping onboarding; drill into a vendor detail view |
| **Orders** | Master-order administration and status advancement |
| **Returns** | Approve or reject return requests and record refunds |
| **Promo Codes** | Create and deactivate platform discount codes |
| **Reviews** | Moderation queue — hide, flag, resolve reports, with report counts per review |
| **Finance** | Payout approve/reject queue, commission rules, seller fees, seller promotions |
| **Users** | Role changes and account suspension |
| **Audit Logs** | Filter by action and entity type, free-text search, pagination, colour-coded action families |
| **Content** / **Storefront** | Offers, policies and other site content |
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

- `/tech-articles` index with cards, `/tech-articles/[slug]` article, `/tech-articles/category/[slug]` archive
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

- **Server actions** in `lib/actions/`: account, admin, blog, categories, checkout, messages, orders, payments, payouts, products, promos, returns, reviews, vendors
- **Database functions own every money and stock write:** `quote_order`, `place_order`, `advance_suborder_status`, `cancel_order`, `admin_set_order_status`, `request_return`, `review_return`, `request_payout`, `process_payout`. Clients have no direct write access to orders, wallets or the ledger
- **Row-level security** on every table, with column-level grants so seller KYC details are not public
- Zod validation for mutations; centralised auth helpers: `requireAuth`, `requireRole`, `requireAdmin`, `requireVendor`
- **Transactional email** through Resend (`lib/email`), for order confirmation, order status and return decisions. It does nothing unless configured
- **Analytics:** GA4 loads only when `NEXT_PUBLIC_GA_ID` is set and the visitor accepts

### File uploads

- Supabase Storage with a configurable bucket and folder
- **5 MB cap**, restricted to JPG, PNG, WEBP, GIF
- Paths namespaced per authenticated user; upload blocked when signed out
- Vendor documents additionally accept PDF, and record original filename, byte size and MIME type
- Vendor documents go to a **private** bucket and are opened through a one-minute signed link

---

# Unfinished edges

See [missing.md](missing.md) for the full list. The ones that matter before launch:

1. **Payment gateways are untested** against the eSewa and Khalti sandboxes.
2. **Cash on delivery can pay a seller twice:** the seller collects the cash on self-delivery, and the wallet is still credited with their earnings. This needs a business decision.
3. **Refunds are manual.** The admin records a reference; no money moves through the app.
4. **Unpaid online orders keep their stock reserved** until someone cancels them.
5. **The contact phone number is a placeholder** unless overridden.
6. **No signed-in browser tests.** Automated tests cover the database rules and check that queries match the schema.

---

# Route reference

**Public**

```
/                       /products               /products/[id]
/categories             /categories/[id]        /featured
/search                 /store/[slug]           /about
/sell                   /tech-articles          /tech-articles/[slug]
/cart                   /pc-builder             /student-maker
/terms                  /privacy                /returns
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
/account/reviews        /account/addresses      /account/notifications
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
/api/account/export     /api/documents          /api/payments/*
/sitemap.xml            /robots.txt             /manifest.webmanifest
```

---

# Getting started

### Prerequisites

- Node.js 22+ (the test script uses a glob that older versions do not expand)
- pnpm 10
- A Supabase project

### Environment

Copy `.env.example` to `.env.local`. Required:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Optional, each enabling a feature:

| Variable | Enables |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Online payments (with gateway keys), buyer emails |
| eSewa / Khalti keys (see `.env.example`), `KHALTI_LIVE` | Those gateways |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email |
| `NEXT_PUBLIC_GA_ID` | GA4 behind the consent banner |

### Install and run

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

```bash
pnpm typecheck    # tsc --noEmit
pnpm test         # database rules (in-memory Postgres) and query/schema contract
pnpm build        # production build
pnpm start        # serve the build
```

CI (`.github/workflows/ci.yml`) runs typecheck, test and build.

### Database migrations

Apply the files in `supabase/migrations/` in filename order. Each can be re-run, but
**re-running `20260903` on its own restores the older, more permissive grants and policies**:
run `20261213` again afterwards.

`20261213_marketplace_hardening.sql` and this code must be deployed together. The code calls
functions that the older schema does not have.

### First-run setup

1. Apply the migrations.
2. Visit `/admin/setup` immediately to create the first admin. Until an admin exists, the first
   signed-in user to use that page becomes one.
3. Seed categories from the admin **Categories** tab, then approve a vendor so products can be
   listed.

---

# Project structure

```
app/          routes: storefront, account/, admin/, vendor/, auth/, api/
components/   layout, sections, products, cart, checkout, orders, account, vendor, admin, ui
hooks/        client hooks
lib/          actions/, supabase/, payments/, email/, seo/, types, validation, auth
supabase/     migrations/
tests/        database.test.mjs, contract.test.mjs
```

---

*Design brief and session history live in `MASTER-PROMPT.md` and `AGENTS.md`.*
