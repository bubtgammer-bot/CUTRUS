# Testing
## Run in the build environment (PostgreSQL 16, Chromium)
| Command | What it proves | Result |
|---|---|---|
| `npm run test:db` | migrations apply; permissions/RLS, ordering, concurrency, payments, lifecycle, admin functions (against a Supabase **stub**) | 118 passed |
| `npm run test:e2e` | the real page files and server actions in Chromium against PostgreSQL: shopping, checkout, payment verification, requests, admin edits, uploads, roles, offline page, every listed page at 360/390/768/1024/1440 px without horizontal overflow | 46 passed |
| `npm run test:server` | SSLCOMMERZ confirmation logic with a **simulated** provider; CSV safety | 7 passed |

## Important limits of the browser tests
Next.js was not available. `tests/harness` bundles `src/` with esbuild and replaces Next.js APIs, Supabase Auth/REST/Storage and Framer Motion with stand-ins; 3D falls back to the image. It does not exercise Next.js rendering, caching, `proxy.ts`, route handlers over HTTP, metadata, `next build`, real fonts, or real Supabase.

## Other checks
All 90 files in `src/` plus `next.config.ts` were bundled with esbuild (third-party packages external): no syntax errors and no broken internal imports or exports. This is not type checking.
A TypeScript pass with stand-in declarations for React/Next showed only errors caused by those stand-ins; that is **not** a real type check. ESLint was run only on plain JavaScript test/script files with a minimal rule set.

## Not run
`npm install`, real `tsc`, project ESLint, `next build`, real Supabase, SSLCOMMERZ sandbox, load testing, accessibility audit, Lighthouse, physical devices, Safari/Firefox, PWA install prompt.

## Preview without Supabase
With PostgreSQL 16 installed plus esbuild, tailwindcss, react, react-dom and playwright available: `npm run preview:offline` → http://127.0.0.1:4321 (demo data; admin login printed). It is a test harness, never a deployment.
