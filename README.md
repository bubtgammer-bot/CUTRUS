# CUTRUS

Single-vendor e-commerce for Bangladesh: customer storefront (PWA) and admin Business Command Center on Next.js + Supabase (PostgreSQL).

> **Status: release candidate (1.0.0-rc.2), not production-verified.** `next build`, full TypeScript checking, ESLint, Framer Motion, the 3D scenes and a real Supabase project have **not** been run (the build environment had no package access). See CHECKLIST.md and do the first-run steps below before taking orders.

## Quick start
Requires Node 20.9+ and a Supabase project.

```bash
npm install            # creates package-lock.json; commit it
cp .env.example .env.local   # fill in values (ENVIRONMENT_VARIABLES.md)
# apply supabase/migrations/*.sql in order (DEPLOYMENT.md)
npm run typecheck && npm run lint && npm run build   # first-time verification
npm run dev
```
Create the first Super Admin: sign up at `/account/register`, then run in the Supabase SQL editor:
`select app.bootstrap_super_admin('you@example.com');` and sign in at `/admin/login`.

Optional demo catalogue (never on a live store): `supabase/seed_demo.sql`.

## Required external accounts and credentials
Supabase project (required) · Vercel and GitHub (deployment) · real bKash/Nagad/Rocket/bank numbers (manual payments) · SSLCOMMERZ store ID and password (online payment only) · an SMTP provider configured in Supabase Auth (confirmation and reset emails).

## Previews
`docs/previews/` holds screenshots taken from this source through the test harness with demo data (see TESTING.md). Fonts in them are local stand-ins for Bodoni Moda and Hanken Grotesk.

## Documentation
ARCHITECTURE · DATABASE · SECURITY · DEPLOYMENT · ENVIRONMENT_VARIABLES · ADMIN_GUIDE · TESTING · CHECKLIST · CHANGELOG
