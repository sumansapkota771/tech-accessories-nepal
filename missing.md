# Missing & Incomplete Features — Tech Accessories Nepal

_First audit: 2026-09-04. Updated: 2026-12-13. The earlier text is in git history._

✅ means written and covered by the checks in section 0 of `TEST_CASES.md`. It does **not** mean
tested in a signed-in browser or against a live database.

## Must-build

| # | Item | State | Still open |
|---|---|---|---|
| 1 | Online payment database layer | ✅ `payments` table, `record_payment`, amount taken from the gateway | Sandbox-test eSewa and Khalti. The eSewa signing format has not been checked against their official documentation |
| 2 | Promo codes apply at checkout | ✅ Priced and charged by the database | |
| 3 | Returns and refunds | ✅ Buyer request, admin review, ledger entry, optional restock | No gateway refund API; refunds are sent by hand |
| 4 | Transactional email | ✅ Order confirmation, order status, return decision (Resend) | Needs `RESEND_API_KEY` and `EMAIL_FROM`. No payout email; password reset stays on Supabase Auth |
| 5 | Open notification inserts | ✅ Closed | |
| 6 | Email verification | ✅ Enforced in `place_order`; resend button | |
| 7 | Account deletion and data export | ✅ | |
| 8 | Buyer notifications inbox | ✅ | |
| 9 | Saved address book | ✅ | |
| 10 | Restock on cancellation | ✅ Every path | |
| 11 | Monitoring, tests, rate limits | Partly: tests, CI, database rate limits on orders, promo checks and admin notifications | No Sentry. No browser tests. Sign-in rate limits are Supabase Auth's own |
| 12 | Conversion tracking | ✅ GA4 `add_to_cart`, `begin_checkout`, `purchase` | No `view_item` |
| 13 | Cookie consent | ✅ Gates GA4 | SVG uploads are not sanitised |
| 14–15 | Order timeline and admin order view | ✅ (earlier) | |

## Nice-to-have

Done: low-stock alerts, earnings CSV export, search term sanitising, promo and return admin tabs,
newsletter stored on the server, onboarding toasts, linked web manifest, homepage JSON-LD, search
icon fix, removal of the unused "most helpful" sort.

Still missing:

- **Search:** no index, description search or relevance ranking; no brand, rating, condition or seller filters
- **Sellers:** bulk product upload, carrier or shipping-label integration, automated payouts
- **Admin:** bulk actions, dispute queue, broadcast messages, feature flags, reporting of listings or sellers
- **Auth:** two-factor sign-in. A Google sign-in button was added separately on 2026-12-13; it needs the provider enabled in Supabase and has not been tested here
- **PWA:** service worker, offline support, web push
- **Newsletter:** double opt-in
- **SEO:** `priceValidUntil` and `shippingDetails` on product offers
- **Config:** the Supabase clients still fall back to a placeholder URL when the environment is missing

## Decisions needed before launch

1. **Cash on delivery and seller self-delivery:** the seller collects the cash, and the wallet is
   also credited with their earnings. Either record the platform's commission as money the seller
   owes, or have the platform collect the cash.
2. **Unpaid online orders** hold stock until cancelled. Decide on an automatic expiry.
3. **Old ledger entries** that charged commission twice are not corrected.
4. **Reviewer names** appear to show as "Anonymous" to other people, because profiles are readable
   only by their owner and admins. Publishing names is a privacy choice.
5. **Contact phone number** is a placeholder.
