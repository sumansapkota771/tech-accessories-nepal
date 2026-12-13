# Website Test Cases & Results — Tech Accessories Nepal

**Tested by:** Automated website audit run against the local dev server, followed by fix verification against the production build (`next start`)
**Date:** 2026-09-02
**Server:** Next.js 14.2.16 dev server at `http://localhost:3000` (mock data source); fixes re-verified on `next start`
**Method:** HTTP-level testing (status codes, redirects, HTML content, meta tags, build). Interactive flows that require a live database, real auth session, or a browser are listed as **Manual** test cases.

---

## 0. Run of 2026-12-13

The sections after this one record the run of 2026-09-02, which used a mock data source that has
since been removed.

| Check | How | Result |
|---|---|---|
| Migrations | All four applied to an empty in-memory Postgres (PGlite, with a Supabase stub), then re-run | Pass |
| Database rules | `tests/database.test.mjs`, 22 cases: pricing, promos, orders, stock, cancellation, returns, payouts, permissions, deletion, home page numbers | 22/22 pass |
| Queries match the schema | `tests/contract.test.mjs`: every `.from()` and `.rpc()` call with a literal name checked for tables, columns, joins, parameters and execute rights | Pass, after fixing 5 bugs it found |
| Types | `tsc --noEmit` | Pass |
| Production build | `next build` with placeholder settings | Pass |
| HTTP smoke test | `next start`, no backend: public pages, sign-in redirects, unauthenticated API calls | Pass |

**Not tested:** any signed-in flow in a browser, real Supabase (auth, storage, realtime), the
eSewa and Khalti sandboxes, email delivery, GA4, mobile layouts. The live database was neither
read nor changed. TC-M1 to TC-M9 in section 5 are still pending; also walk through returns, promo
codes, saved addresses, notifications, data export, account deletion and seller document upload.

---

## 1. Summary

| Area | Cases | Pass | Fail | Notes |
|------|-------|------|------|-------|
| Public page routing | 16 | 16 | 0 | All respond 200 |
| Dynamic catalog pages | 9 | 9 | 0 | Products, categories, brands, articles, search |
| Route protection / auth gate | 11 | 11 | 0 | All redirect unauth users correctly |
| Auth pages | 6 | 6 | 0 | All respond 200 |
| API endpoints | 4 | 4 | 0 | Correct behavior for current config |
| Metadata / SEO routes | 4 | 4 | 0 | robots, sitemap, manifest, 404 |
| Content integrity | 6 | 6 | 0 | 3 encoding/SEO defects found & fixed (see Defects Log) |
| Build verification | 1 | 1 | 0 | `next build` passes, no type errors |
| Fix verification (prod) | 9 | 9 | 0 | D1–D5 re-checked on `next start` — all fixed |
| **Total automated** | **66** | **66** | **0** | |
| Manual cases pending | 9 | — | — | Require DB + browser |

**Overall verdict: Site operates correctly.** All routes render, auth gating and redirects work, the custom 404 page functions, the production build compiles cleanly, and there are no runtime crashes. All 5 defects found during the audit (D1–D5) were **fixed and re-verified against a production build**.

---

## 2. Test Environment

- OS: Windows (win32) — PowerShell 5.1
- App: `tech-accessories-nepal` — Next.js 14.2.16 App Router, React 18, TypeScript strict, Supabase
- Data source: `DATA_SOURCE=mock` (avoids dependence on live database; note this means DB-backed behaviour was not exercised)
- Package manager: pnpm
- Fresh `.next` cache; no stale build artifacts

---

## 3. Test Cases & Results

### 3.1 Public Pages (Routing)

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-01 | `GET /` (homepage) | 200, valid title | 200, 548 KB HTML | PASS |
| TC-02 | `GET /products` | 200 | 200 | PASS |
| TC-03 | `GET /categories` | 200 | 200 | PASS |
| TC-04 | `GET /brands` | 200 | 200 | PASS |
| TC-05 | `GET /featured` | 200 | 200 | PASS |
| TC-06 | `GET /search` | 200 | 200 | PASS |
| TC-07 | `GET /cart` | 200 | 200 | PASS |
| TC-08 | `GET /about` | 200 | 200 | PASS |
| TC-09 | `GET /privacy` | 200 | 200 | PASS |
| TC-10 | `GET /terms` | 200 | 200 | PASS |
| TC-11 | `GET /returns` | 200 | 200 | PASS |
| TC-12 | `GET /sell` | 200 | 200 | PASS |
| TC-13 | `GET /tech-articles` (blog) | 200 | 200 | PASS |
| TC-14 | `GET /pc-builder` | 200 | 200 | PASS |
| TC-15 | `GET /student-maker` | 200 | 200 | PASS |
| TC-16 | `GET /blog` (legacy) | Permanent redirect | 308 | PASS |

### 3.2 Dynamic Pages

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-17 | `GET /products/apple-iphone-15` | 200, product page | 200, title `Apple iPhone 15 128GB ...` | PASS |
| TC-18 | `GET /categories/mob-phones` | 200 | 200 | PASS |
| TC-19 | `GET /brands/apple` | 200 | 200 | PASS |
| TC-20 | `GET /tech-articles/best-phone-under-50000-nepal` | 200 | 200 | PASS |
| TC-21 | `GET /tech-articles/category/audio` | 200 | 200 | PASS |
| TC-22 | `GET /store/apple-authorised` | 200 (vendor storefront) | 200 | PASS |
| TC-23 | `GET /search?q=charger` | 200, results page | 200 | PASS |
| TC-24 | `GET /products?category=mob-phones` (filter) | 200 | 200 | PASS |
| TC-25 | `GET /products?sort=price-asc&minPrice=1000&maxPrice=50000` | 200 | 200 | PASS |

### 3.3 Route Protection (Auth Gate)

All of these redirect (`307`) to `/auth/login` when no session cookie is present — expected.

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-26 | `GET /checkout` | Redirect to login | 307 → `/auth/login` | PASS |
| TC-27 | `GET /account` | Redirect to login | 307 → `/auth/login` | PASS |
| TC-28 | `GET /account/orders` | Redirect to login | 307 | PASS |
| TC-29 | `GET /account/profile` | Redirect to login | 307 | PASS |
| TC-30 | `GET /account/wishlist` | Redirect to login | 307 | PASS |
| TC-31 | `GET /account/reviews` | Redirect to login | 307 | PASS |
| TC-32 | `GET /vendor` | Redirect to login | 307 → `/auth/login` | PASS |
| TC-33 | `GET /vendor/onboarding` | Redirect to login | 307 | PASS |
| TC-34 | `GET /admin` | Redirect to login | 307 → `/auth/login` | PASS |
| TC-35 | `GET /admin/content` | Redirect to login | 307 | PASS |
| TC-36 | `GET /admin/setup` | Allowed pre-auth (bootstrap page) | 200 | PASS |
| TC-37 | Auth redirect target | Final page after redirect is login | 200 at `/auth/login` (for /checkout, /account, /vendor, /admin) | PASS |

**Code review note:** `lib/supabase/middleware.ts` enforces role checks too — non-admin hitting `/admin/*` and non-vendor hitting `/vendor/*` are redirected to `/`. Logic reviewed and correct.

### 3.4 Authentication Pages

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-38 | `GET /auth/login` | 200 | 200 | PASS |
| TC-39 | `GET /auth/sign-up` | 200 | 200 | PASS |
| TC-40 | `GET /auth/forgot-password` | 200 | 200 | PASS |
| TC-41 | `GET /auth/reset-password` | 200 | 200 | PASS |
| TC-42 | `GET /auth/verify-email` | 200 | 200 | PASS |
| TC-43 | `GET /auth/auth-code-error` | 200 | 200 | PASS |

### 3.5 API Endpoints

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-44 | `POST /api/promos/validate` `{}` | Validation error (400) | 400 (bad request, code required) | PASS |
| TC-45 | `POST /api/payments/esewa/callback` | Method not allowed (handler is GET) | 405 | PASS |
| TC-46 | `POST /api/payments/khalti/verify` | Method not allowed (handler is GET) | 405 | PASS |
| TC-47 | `POST /api/payments/stripe/webhook` | 404 when Stripe disabled | 404 "Stripe not configured" | PASS (by design — online payment disabled) |

### 3.6 Metadata & SEO Routes

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-48 | `GET /robots.txt` | 200 | 200 (188 B) | PASS |
| TC-49 | `GET /sitemap.xml` | Valid XML sitemap | 200, valid XML, **42 URLs** | PASS |
| TC-50 | `GET /manifest.webmanifest` (PWA) | 200 | 200 (489 B) | PASS |
| TC-51 | `GET /<unknown-route>` | Custom 404 | 404, custom error page (74 KB) | PASS |
| TC-52 | Title / description present | On all pages | Present on every tested page | PASS |
| TC-53 | OpenGraph / Twitter meta | Present | og:title, og:description, og:image, twitter:card present on homepage | PASS |
| TC-54 | Canonical URL tag | `rel=canonical` on pages | Present on all tested pages (home, /products, /categories, /brands, /store/[slug], /search, /featured, /cart, /checkout, /about, /privacy, /terms, /returns, /sell, /pc-builder, /student-maker, /account, /tech-articles) | PASS |
| TC-55 | Image `alt` attributes | All images have alt | 0 images missing alt (37 imgs on homepage checked) | PASS |
| TC-56 | Local + external images load | HTTP 200 | logo 200, Unsplash product photos 200 | PASS |
| TC-57 | theme-color for L/D themes | Present | Present | PASS |

### 3.7 Content Integrity (Encoding)

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-58 | `<title>` readable, no mojibake | Clean unicode | Clean on all pages after fix | PASS |
| TC-59 | Page copy readable (terms/returns) | Clean unicode | `2–5 business days`, `24–48 hours` correct en dashes after fix | PASS |
| TC-60 | Title length / no duplication | Concise unique titles | Site name single occurrence per title: `Bosc | Tech Accessories Nepal`, `Search: charger | Tech Accessories Nepal` | PASS |

### 3.8 Build Verification

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-61 | `pnpm build` | Success, no TS errors | Success — 42 pages generated, TypeScript passes, ESLint skipped by config | PASS |

Largest first-load bundles: `/vendor` 377 KB, `/` 266 KB, `/products/[id]` 240 KB — acceptable, based on three full component suites.

### 3.6A Fix Verification (production build, `next start`)

After applying the D1–D5 fixes, the production build was rebuilt and every fix re-tested.

| ID | Test Case | Expected | Actual | Status |
|----|-----------|----------|--------|--------|
| TC-62 | `GET /products/does-not-exist-x` | 404 | 404 | PASS |
| TC-63 | `GET /categories/nonexistent-cat` | 404 | 404 | PASS |
| TC-64 | `GET /brands/not-a-brand` | 404 | 404 | PASS |
| TC-65 | `GET /tech-articles/not-an-article` | 404 | 404 | PASS |
| TC-66 | `GET /store/not-a-store` | 404 | 404 | PASS |
| TC-67 | `GET /tech-articles/category/fake-cat` | 404 | 404 | PASS |
| TC-68 | Auth gate preserves destination | `?redirect=` on login URL | `/checkout`→`/auth/login?redirect=%2Fcheckout`, `/account`→`...%2Faccount`, `/admin`→`...%2Fadmin`, `/vendor`→`...%2Fvendor` (307) | PASS |
| TC-69 | No duplicated site name in `<title>` | Single occurrence | All tested titles single site name: `Bosc | Tech Accessories Nepal`, `hutkut | Tech Accessories Nepal` | PASS |
| TC-70 | Valid catalog URLs still work | 200 | `/store/hutkut`, `/brands/bosc`, `/products/apple-iphone-15` all 200 | PASS |

**Note on sitemap in mock mode:** the mock-data sitemap lists UUID product/category URLs that the mock storefront (which uses slug IDs) cannot serve. This is a mock-data artifact only — in `DATA_SOURCE=database` both the sitemap and storefront read the same Supabase `products` table, so IDs align. Re-verify against the live DB in TC-M9.

### 3.9 Performance Observation (dev only)

| Route | Steady-state response |
|-------|----------------------|
| `/products/apple-iphone-15` | ~195 ms |
| `/categories/mob-phones` | ~115 ms |
| `/brands/apple` | ~142 ms |
| `/sitemap.xml` | ~226 ms |

First-request times include on-demand compilation (up to ~10 s in dev) and are not representative of production. Production performance should be confirmed on the deployed host (see TC-M9).

---

## 4. Defects Log

> **Status of all defects below: FIXED and re-verified on a production build (`next start`). See §3.6A.**

### D1 — (Medium) Mojibake em-dash corrupts page titles and copy — **FIXED**
**Severity:** Medium (SEO + brand quality; appears in browser tab, search snippets, OG titles)
**Impacted:** Page `<title>` and some body copy on `/products`, `/search`, `/categories`, `/categories/[id]`, `/account`, `/terms`, `/returns`, `/privacy`;
body copy: `2â€“5 business days` (`/terms`), `24â€“48 hours` (`/returns`).
**Root cause:** Source files contain the bytes for `â€"` instead of an em-dash `—`. Example: `app/products/page.tsx` → `"All Products & Curated Hardware â€" Tech Accessories Nepal"`. Verified in the served HTML (hex `C3 A2 E2 82 AC E2 80 9D` where a single `—` = `E2 80 94` is expected).
**Fix:** Cleaned strings in 8 files — `app/products/page.tsx`, `app/search/page.tsx`, `app/categories/page.tsx`, `app/categories/[id]/page.tsx`, `app/account/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `app/returns/page.tsx`. Body ranges rewritten with proper en dashes (`2–5`, `24–48`).
**Verified:** All titles and copy render clean unicode (TC-58, TC-59).

### D2 — (Low/SEO) Non-existent resources respond 200 instead of 404 — **FIXED**
**Severity:** Low–Medium (soft-404; search engines can index non-existent catalog URLs)
**Reproduced by:** `GET /products/does-not-exist-x`, `/categories/nonexistent-cat`, `/brands/not-a-brand`, `/tech-articles/not-an-article`, `/store/not-a-store` → all responded **200** even though each page calls `notFound()`.
**Root cause:** The root layout (`app/layout.tsx`) wrapped `{children}` in `<Suspense fallback={null}>`. This globally enables streaming: the response is committed as `200` before `notFound()` can set the status, so every dynamic page turned missing resources into soft-404s. See Next.js #76501 / #62228 and the `not-found` docs on the Suspense/streaming status-code trade-off.
**Fix:** Removed the root-layout Suspense wrapper (no component in the layout tree needs `useSearchParams`; pages that do — `/auth/login`, `/products` — already have their own Suspense/loading boundary).
**Verified:** All 6 invalid-URL probes now return real `404` (TC-62…TC-67); valid dynamic URLs still return `200` (TC-70).

### D3 — (Low) Duplicate site name in title tags — **FIXED**
**Severity:** Low
Several pages hard-coded `Tech Accessories Nepal` in their page title while the root layout template appends ` | Tech Accessories Nepal` (`app/layout.tsx:34`). Result example:
`Apple iPhone 15 128GB - Tech Accessories Nepal | Tech Accessories Nepal`.
**Fix:** Removed the site name from all page-level titles (template now suffixes it exactly once). Where a data field (`brand.meta_title`) itself embeds the site name, a trailing-site-name strip was added in `app/brands/[slug]/page.tsx`.
**Verified:** Single site-name occurrence per title across all tested routes (TC-69).

### D4 — (Low/SEO) No canonical link tags — **FIXED**
**Severity:** Low
No `rel="canonical"` found on any tested page, despite README claiming canonical URLs (canonicals existed only on `/products/[id]`, `/categories/[id]`, and `/tech-articles*`).
**Fix:** Added `alternates.canonical` via the `getCanonicalUrl()` helper (`lib/seo/canonical.ts`) to all remaining pages: `/`, `/products`, `/categories`, `/brands`, `/brands/[slug]`, `/store/[slug]`, `/search`, `/featured`, `/cart`, `/checkout`, `/about`, `/privacy`, `/terms`, `/returns`, `/sell`, `/pc-builder`, `/student-maker`, `/account`.
**Verified:** Canonical link present on every tested page (TC-54).

### D5 — (Low/UX) No redirect-back after sign-in — **FIXED**
**Severity:** Low
`lib/supabase/middleware.ts` redirected unauthenticated users to `/auth/login` without preserving the destination. After login the user landed on the default page instead of the checkout/account page they originally attempted. The login page already read a `?redirect=` param.
**Fix:** Middleware now appends `?redirect=<original path+query>` to every auth-gate login redirect (admin, vendor, account, checkout). The login page additionally validates the param is a same-site relative path (no open-redirect).
**Verified:** `/checkout`, `/account`, `/admin`, `/vendor` all redirect to `/auth/login?redirect=...` (TC-68).

---

## 5. Manual Test Cases (pending — require live DB + browser)

| ID | Test Case | Precondition | Steps to verify |
|----|-----------|--------------|-----------------|
| TC-M1 | Cart add/update/remove | Signed-in user | Add product to cart from product card + detail page; verify line total, quantity caps, removal; persist across reload. |
| TC-M2 | Full checkout (COD) | Signed-in user with cart | Address → delivery method → order review → place order; verify suborder split by vendor, order events timeline, payment status `cod`. |
| TC-M3 | Promo code validation | Valid/invalid/expired/stale codes | Apply each; verify min-order, max-uses, vendor-scope, 50% cap enforcement. |
| TC-M4 | Auth lifecycle | Test email | Sign-up → email verify → login → forgot/reset password. |
| TC-M5 | Account pages | Signed-in user | Orders list/tracking, profile edit, wishlist toggle, reviews write/edit/delete + photos. |
| TC-M6 | Vendor onboarding + dashboard | User | Complete 6-step application; verify vendor role granted; check 10-tab dashboard, earnings, payouts, documents upload. |
| TC-M7 | Admin console | Admin user | `/admin` 14 tabs: product QC approve/reject, category/vendor management, finance/ledger, payouts, audit logs, settings. |
| TC-M8 | Blog CMS | Admin user | Create article with all 7 block types; draft → review → scheduled → publish; live SEO score panel; media library. |
| TC-M9 | Production smoke test | Deployed site | Confirm pages/SEO on real domain; Lighthouse performance; PWA install; verify payments remain disabled as intended. |

---

## 6. Recommendations

1. **Run TC-M1…TC-M9 against the live database before go-live**, since DB-backed flows (cart, orders, roles) were not exercised in this mock-data run. In particular confirm the sitemap→storefront ID alignment noted after TC-70 on a real `DATA_SOURCE=database` run.
2. Watch bundle sizes — `/` 266 KB and `/products/[id]` 240 KB first-load JS are heavy; code-split the vendor dashboard (377 KB) further if reports show CLS/LCP issues.
3. D5 hardening: consider redirecting authenticated admin/vendor attempts to `/` with closeable banner messages, and add a timeout to the temporary session on the login redirect param.