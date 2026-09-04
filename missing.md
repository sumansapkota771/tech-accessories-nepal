# Missing & Incomplete Features — Tech Accessories Nepal

_Audit date: 2026-09-04. Scope: `app/`, `components/`, `lib/`, `supabase/migrations/`, `middleware.ts`, `next.config.mjs`._

This document lists what a production multi-vendor marketplace needs that this codebase does
**not** yet have (or only partially has). It is grouped **MUST-BUILD** (blocks a real launch) and
**NICE-TO-HAVE** (expected, not blocking). Each entry says what exists today, what's missing, the
files involved, and why it matters.

> Items delivered in the current change set are marked ✅ and kept here for context.

---

## MUST-BUILD

### 1. Online payments have no database layer
- **Today:** `lib/payments/{esewa,khalti,stripe,capture}.ts` implement gateway signing and
  verification. Checkout (`components/checkout/checkout-form.tsx`) calls `initiatePayment()`.
- **Missing:** the `payments` table and the `record_payment` RPC that `lib/payments/capture.ts`
  and `lib/actions/checkout.ts` / `lib/actions/payments.ts` call **do not exist in any migration**
  (`supabase/migrations/20260903_full_database_setup.sql` has no `payments` table, no
  `record_payment` function). Selecting eSewa or Khalti at checkout will throw at runtime.
- **Also:** `capturePayment` compares `Number(order.total_amount)` against itself instead of the
  gateway-reported amount — the "anti-fraud" amount check is a no-op.
- **Do:** add the `payments` table + `record_payment` / capture RPCs; pass the real gateway amount
  into `capturePayment`; sandbox-test eSewa + Khalti end to end. Or ship **COD-only** and hide the
  online options in `lib/actions/payments.ts` (`PAYMENT_PROVIDERS`).

### 2. Promo codes never actually apply
- **Today:** `POST /api/promos/validate` validates a code; the cart UI
  (`components/cart/cart-summary.tsx`) says a discount "will be applied at checkout".
- **Missing:** `lib/actions/checkout.ts` `placeOrder()` takes **no promo argument** and hardcodes
  `discount_amount: 0`. `promo_codes.used_count` is never incremented. The discount is never
  charged.
- **Do:** thread the validated promo through `placeOrder`, recompute totals server-side, write
  `discount_amount`, and increment usage atomically.

### 3. Returns & refunds are declared but not real
- **Today:** `lib/types.ts` and `lib/order-transitions.ts` model `returned` → `refunded`.
- **Missing:**
  - The DB `orders_status_check` / `suborders_status_check` constraints
    (`20260903_full_database_setup.sql`) **omit `returned` and `refunded`** — the transitions the
    code allows are rejected by Postgres. `payment_status` CHECK omits
    `processing` / `cancelled` / `partially_refunded` that the TS type has.
  - No buyer "request a return" UI anywhere (`components/orders/order-details.tsx` buyer actions =
    Cancel, Reorder, Receipt).
  - No admin refund UI — `components/admin/admin-finance.tsx` only handles **vendor payouts**.
  - No gateway refund call (nothing hits eSewa/Khalti/Stripe refund APIs). `financial_ledger` has
    a `refund` type that is never written (only `reversal`).
  - `components/admin/admin-orders.tsx` exposes `returned`/`refunded` in the status dropdown → the
    DB will reject the update.
  - The DB function `public.validate_order_transition` referenced in
    `lib/order-transitions.ts:5` does not exist.
- **Do:** align the CHECK constraints with the TS unions; add a return-request flow + admin
  approval + gateway refund + ledger `refund` entries.

### 4. No transactional email
- **Today:** in-app `notifications` table only. Supabase Auth's built-in emails (confirm,
  reset) are the only mail sent, on the shared SMTP rate limit.
- **Missing:** no email provider (`package.json` has no `resend`/`@sendgrid`/`nodemailer`), no
  `lib/email`, no env vars. No order-confirmation, shipping, payout, or receipt emails. On COD
  success the buyer gets **no** notification (only the vendor does —
  `lib/actions/checkout.ts`).
- **Do:** integrate Resend (or SMTP) + branded templates for order confirmation, status change,
  payout, and password reset. Attach the receipt route as a link.

### 5. `notifications` INSERT policy is wide open
- **Today:** `notifications_insert_system` is `FOR INSERT TO authenticated WITH CHECK (true)`
  (`20260903_full_database_setup.sql`).
- **Risk:** any signed-in user can insert notification rows for any other user with arbitrary
  `title` / `message` / `link` (phishing vector). `notifications_update_own` has `USING` but no
  `WITH CHECK`.
- **Do:** restrict INSERT to `user_id = auth.uid()` or a service-role path; add `WITH CHECK` to
  the UPDATE policy.

### 6. Email verification is not enforced
- **Today:** `app/auth/sign-up` sends a verification mail; `app/auth/verify-email` is a **static
  page with no "resend" button**.
- **Missing:** `lib/supabase/middleware.ts` never checks `user.email_confirmed_at`. Enforcement
  depends entirely on the Supabase project's "Confirm email" toggle (not in the repo).
- **Do:** gate `/checkout` (at least) on a confirmed email; add a resend action.

### 7. No account deletion / data export (GDPR / Play-store / basic trust)
- **Today:** RLS `profiles_delete_own` exists but there is **no UI** and no `auth.admin.deleteUser`
  call anywhere. `components/account/profile-form.tsx` only has "Reset Password".
- **Do:** add "Delete my account" (soft-delete + auth user removal + data scrub) and a
  "Download my data" export in the account area.

### 8. Buyer has no notifications inbox
- **Today:** buyers receive `notifications` rows (order status, messages) they can **never see** —
  there is no bell in `components/layout/header.tsx` and no `/account/notifications` route.
  Vendors have `components/vendor/vendor-notifications.tsx`; buyers have nothing.
- **Do:** add a header bell with unread count + an inbox page reading the `notifications` table.

### 9. No saved address book
- **Today:** `profiles.address` is a single free-text field
  (`components/account/profile-form.tsx`). `components/checkout/checkout-form.tsx` re-enters the
  full address every order with no save/select.
- **Do:** an `addresses` table + CRUD in the account area + an address picker at checkout.

### 10. Suborder cancellation does not restock inventory
- **Today:** buyer `cancelOrder` (`lib/actions/orders.ts`) restocks. A **vendor** moving their
  suborder `pending → cancelled` via `advanceSuborderStatus` does **not** call `increment_stock`,
  and admin `advanceMasterOrderStatus` does a bare `update({status})` with no restock and no
  refund.
- **Do:** restock on every cancellation path; add "reject with reason" for vendors.

### 11. No error monitoring, no tests, no rate limiting
- **Missing:** no `@sentry/*` (errors go to `console.error` only — 97 call sites); **zero** test
  files / no test runner; no `.github/` CI; no rate limiting on auth, checkout, promo validation,
  or review creation (`lib/actions/reviews.ts` even catches a `"Rate limit"` message from a DB
  trigger that **doesn't exist**).
- **Do:** add Sentry, a Playwright/Vitest smoke suite for auth + checkout + payments, an Upstash
  (or middleware) rate limiter on the sensitive endpoints, and a CI workflow.

### 12. No analytics / conversion tracking
- **Today:** only `@vercel/analytics` (pageviews) in `app/layout.tsx`.
- **Missing:** no GA4 / GTM / Meta Pixel; no `view_item` / `add_to_cart` / `begin_checkout` /
  `purchase` events. The funnel is unmeasurable.
- **Do:** add GA4 + e-commerce events at the cart / checkout / order-confirmation boundaries.

### 13. No cookie consent; `dangerouslyAllowSVG`
- **Missing:** no cookie/consent banner (Vercel Analytics loads unconditionally). `next.config.mjs`
  had `dangerouslyAllowSVG: true` with no CSP — now sandboxed with a CSP (✅ this change set) but
  ideally SVG uploads should be sanitised or disallowed.
- **Do:** add a consent banner that gates analytics; consider rejecting SVG on upload.

### 14. Order timeline was invisible to buyers/vendors ✅ (fixed this change set)
- `order_events` had only an admin RLS policy, so `getOrderTimeline` returned `[]` for buyers and
  vendors. The `20260904_order_chat.sql` migration adds an `order_events_participant_read` policy.

### 15. Admins could not open an order ✅ (fixed this change set)
- `/orders/[id]` was hard-filtered by `user_id`, so the admin "view order" action 404'd.
  `app/orders/[id]/page.tsx` now resolves buyer / vendor / admin and renders for all three.

---

## NICE-TO-HAVE

### Reviews
- **Helpfulness voting is not implemented.** `ReviewSortOption` in `lib/types.ts` includes
  `most_helpful`, but `components/products/product-reviews.tsx` omits it from the sort select and
  there is no `review_votes` table / `helpful_count` column. Either build voting or drop the
  option from the type.
- Verified-purchase badge (`product-reviews.tsx`) is hardcoded, not data-driven (safe today since
  RLS enforces verified purchase, but brittle).

### Search
- `lib/catalog-db.ts` search is `ILIKE '%term%'` on name/brand/sku with **no index**, no
  description search, no full-text / trigram / relevance ranking. Blog search
  (`app/search/page.tsx`) is in-memory `JSON.stringify(content).includes()` over every post.
- The `term` is interpolated raw into the PostgREST `.or()` filter string — a `,` `.` or `)` in
  the query can corrupt the filter. Sanitise it.
- **Facets:** only category / price / in-stock / featured. No brand, rating, condition, or vendor
  filter; no facet counts. Consider Postgres FTS or Typesense/Meilisearch as the catalogue grows.

### Vendor platform
- No CSV/Excel **sales or earnings export** (`components/vendor/vendor-analytics.tsx` is charts
  only).
- No **low-stock alerts** — `products.low_stock_threshold` exists but nothing notifies on it.
- No **bulk product upload** (CSV import).
- No **shipping-label / carrier integration** — the vendor types a tracking number by hand
  (`components/vendor/vendor-orders.tsx`).
- Payouts are manual bank transfer only (`lib/actions/payouts.ts`) — no automated disbursement.

### Admin
- No **bulk actions** (orders/products/vendors/users are edited one row at a time).
- No **dispute-resolution** queue (no dispute entity).
- No **broadcast** / mass-notification tool.
- No **feature flags** (`components/admin/admin-settings.tsx` is read-only info).
- Content moderation covers **reviews only** — no reporting of listings or vendors.

### Auth
- No **OAuth** providers (Google/Facebook/Apple) — login is password-only, though
  `app/auth/callback/route.ts` already handles the PKCE exchange.
- No **2FA / MFA**.

### PWA / mobile
- `public/manifest.webmanifest` exists but is **not linked** — `app/layout.tsx` metadata has no
  `manifest` field, so "Add to Home Screen" doesn't offer the app identity.
- No service worker, no offline support, no web push.

### SEO
- No `Organization` / `Store` JSON-LD on the homepage (`getOrganizationSchema` /
  `getLocalBusinessSchema` exist in `lib/seo/structured-data.tsx` but are never rendered).
- Product `Offer` JSON-LD likely lacks `priceValidUntil` / `shippingDetails` (Google Merchant
  warnings).

### Misc stubs to finish or remove
- **Newsletter** (`components/layout/newsletter-form.tsx`) writes emails to `localStorage` and
  always shows "Subscribed!" — no server persistence, no list, no double opt-in.
- `components/vendor/vendor-onboarding-form.tsx` uses raw `alert()` for file-validation errors
  (inconsistent with the toast system).
- `lib/supabase/{server,client}.ts` silently fall back to `placeholder.supabase.co` when env is
  missing — this masks misconfiguration; fail loudly in production instead.
- Search empty-state emoji is mojibake (`app/search/page.tsx`).
- `README.md` is stale (says 30 routes / `/blog` / "only the blog migration is version
  controlled" — the full schema is now in `20260903_full_database_setup.sql`).

---

## Delivered in this change set (for reference)

- ✅ Dead-code removal: ~22 unused files, the mock-data path (`lib/catalog-mock.ts`,
  `lib/data-source.ts`, `data/mock/`), unused deps (`sonner`, unused Radix packages).
- ✅ **Order chat** — `order_messages` table + RLS + realtime; buyer ⇄ vendor with admin
  observe/post-as-support. Replaces the fake "Contact Support" button.
- ✅ **Downloadable receipts** — print-optimised `/orders/[id]/receipt` (buyer) and
  `/vendor/orders/[suborderId]/receipt` (vendor, with payout breakdown). Replaces the fake
  "Download Invoice" button.
- ✅ `order_events` participant RLS + admin order-view fix (items 14, 15 above).
- ✅ Mobile: order-details → `shell`, vendor Orders tab strip, admin vendor-detail tabs, ~11
  `DialogContent` mobile-inset fixes, filter-row wrapping.
- ✅ Images: ~15 customer-facing `<img>` → `next/image`; `next.config.mjs` AVIF + SVG CSP sandbox;
  raster `public/placeholder.png`.
- ✅ Perf: `/vendor` dashboard code-split (380 kB → ~240 kB first load); homepage `force-dynamic`
  → `revalidate`; ~14 route `loading.tsx` skeletons.
