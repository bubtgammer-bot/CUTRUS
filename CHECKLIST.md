# Checklist
Statuses: **Tested** = exercised by the tests in TESTING.md (with their stand-ins). **Written** = code exists, not exercised. **Not built**.

| Area | Status |
|---|---|
| Migrations, RLS, permissions, atomic order, stock reservation, idempotency | Tested (Supabase stub) |
| Home, catalogue, search, product page, wishlist, cart, guest checkout, tracking, requests | Tested (harness) |
| Manual payment submission and verification; COD; refunds | Tested (database; verification also in browser) |
| Accounts: register, sign-in, profile page | Tested (simulated Auth) |
| Address book, reviews, password reset | Database parts tested; screens partly Written |
| Admin dashboard desktop/mobile, sidebar, drawer, products, orders, payments, coupons, banners, inventory, roles | Tested (harness) |
| Other admin screens | Render tested; not every form submitted |
| Staff notification preferences | Tested (database and harness) |
| Change password and sign out other devices (admin) | Screen renders in harness; actions Written, need real Supabase Auth |
| Uploads | Tested with simulated storage |
| Offline page and cache safety | Tested in Chromium |
| PWA install on devices | Written |
| SSLCOMMERZ | Logic tested with simulated provider; routes Written; never run against SSLCOMMERZ |
| Framer Motion, React Three Fiber, Next.js image/font/metadata behaviour, proxy.ts, sitemap/robots/manifest | Written, never run |
| `npm install`, TypeScript, ESLint, `next build` | **Not run** |
| Real Supabase, Vercel, load, accessibility and security audits | **Not run** |

## Not built
- Automatic email/SMS (order updates, support replies). Needs a provider.
- Courier API integrations (courier and tracking fields only).
- IP-based rate limiting, a script/style Content-Security-Policy (only frame, object, base and form rules are set), enforced staff MFA.
- Campaign analytics beyond coupon redemptions.
- Real product photography (placeholder vector art only).

## Owner acceptance criteria not yet met
"Build and runtime issues are addressed" and "responsive behaviour is verified" are only partly met: layouts were checked in Chromium through the test harness, never in a real Next.js build or on physical devices. Treat this package as a release candidate until the first section of "Before launch" passes.

## Before launch
- [ ] npm install, typecheck, lint, build pass
- [ ] Migrations applied to a fresh Supabase project; Super Admin created
- [ ] A full test order on a preview deployment, including upload, password reset and offline mode
- [ ] Real payment numbers, shipping charges, contact details
- [ ] Upazila list checked against official source
- [ ] Policies reviewed; demo data absent
