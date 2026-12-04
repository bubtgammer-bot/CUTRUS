# Architecture
- **Next.js App Router.** `src/app/(store)` customer site, `src/app/admin` admin. They share only primitives (forms, icons, order summary).
- **Database-centred logic.** Pages and server actions (`src/actions`) call PostgreSQL functions over Supabase RPC. Pricing, stock, coupons, order states, payments and permissions are decided in SQL.
- **No Supabase SDK.** `src/lib/supabase.ts` is a small server-only client for REST/Auth/Storage. Sessions are httpOnly cookies refreshed by `src/proxy.ts`.
- **Generic admin manager.** Secondary resources use `/admin/manage/[resource]` (fields in `src/lib/resources.ts`, column allow-list in migration 0006). Dashboard, products, orders, payments, inventory, customers, reports and team have dedicated screens.
- **Motion and 3D** are isolated in `components/motion` and `components/three`; a static image is the fallback on weak devices, reduced motion or data saver.
- **PWA.** `app/manifest.ts`, `public/sw.js`: only the offline page and static art/icons/build assets are cached.

## Design reference mapping
| Reference | Implemented in |
|---|---|
| 01 mobile homepage | `app/(store)/page.tsx`, `HeroSlider`, `ProductCard` (compact), mobile `Header` |
| 02 bottom navigation | `components/store/BottomNav.tsx` (route-driven raised circle with moving notch) |
| 03 admin sidebar | `components/admin/Shell.tsx` (glass pills, flowing active tab, collapse with tooltips, mobile drawer) |
| 04 desktop dashboard | `components/admin/DashboardDesktop.tsx` |
| 05 mobile admin | `components/admin/DashboardMobile.tsx` and mobile tab bar in `Shell` |

Deliberate differences: CUTRUS colours; original vector artwork instead of the photographs; the hero dots count real banners; categories and products come from the database; rating rows appear only when approved reviews exist.
