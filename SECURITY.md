# Security
- RLS is enabled on every public table. Browser roles have no write access; writes go through `security definer` functions that validate input and check permissions.
- Function execution is revoked by default and allow-listed in migration 0008.
- Admin access = Supabase Auth user + active `staff` row + role permission, checked in the database (page checks are an extra layer).
- Prices, discounts, shipping and stock are recomputed in SQL. Manual payments are never auto-confirmed.
- SSLCOMMERZ notifications are re-validated server-to-server; amount, currency and replay are checked. `gateway_confirm` is service-role only.
- Uploads: staff only, 8 MB, type decided by file signature, bucket MIME allow-list.
- Cookies are httpOnly, SameSite=Lax, Secure in production. Private pages are `no-store` and never cached by the service worker.
- Rate limits (database): ordering, tracking, coupon, payment submission, contact, newsletter, reviews. They are keyed by phone/email/cart, **not IP**; add Vercel Firewall or similar and enable CAPTCHA/rate limits in Supabase Auth.
- Audit log records administrative changes.

## Not done
No external security audit or penetration test. The Content-Security-Policy covers only framing, objects, base URI and form targets; there is no script or style policy. No staff MFA enforcement (enable MFA/strong passwords in Supabase). Dependencies have not been audited: run `npm audit` after install.
