# Database
Apply `supabase/migrations` in filename order.

| File | Contents |
|---|---|
| 0001_schema | tables, constraints, indexes |
| 0002_security | helpers, rate limits, Row Level Security |
| 0003_catalog_cart | catalogue, cart, shipping, coupon pricing |
| 0004_orders | atomic ordering, payments, lifecycle, returns, refunds |
| 0005_account_engagement | accounts, wishlist, reviews, contact, newsletter, pages |
| 0006_admin | dashboard, products, inventory, generic CRUD, staff, reports |
| 0007_reference_data | locations, shipping, roles, payment methods, settings, default content |
| 0008_storage_grants | media bucket and function allow-list (apply last) |

## Tables
- `public.admin_roles`
- `public.role_permissions`
- `public.staff`
- `public.customers`
- `public.shipping_zones`
- `public.divisions`
- `public.districts`
- `public.upazilas`
- `public.shipping_methods`
- `public.customer_addresses`
- `public.categories`
- `public.brands`
- `public.products`
- `public.product_media`
- `public.product_variants`
- `public.inventory_movements`
- `public.collections`
- `public.collection_products`
- `public.campaigns`
- `public.coupons`
- `public.carts`
- `public.cart_items`
- `public.wishlist_items`
- `public.payment_methods`
- `public.orders`
- `public.order_items`
- `public.order_events`
- `public.payments`
- `public.payment_events`
- `public.refunds`
- `public.coupon_redemptions`
- `public.order_requests`
- `public.reviews`
- `public.support_messages`
- `public.newsletter_subscribers`
- `public.banners`
- `public.home_sections`
- `public.pages`
- `public.nav_links`
- `public.settings`
- `public.notifications`
- `public.audit_logs`
- `app.rate_limits`
- `app.resources`

## Key rules
- Inventory lives on `product_variants` (`stock_on_hand`, `stock_reserved`, with a check that reserved never exceeds on hand). Every change is written to `inventory_movements`.
- Placing an order reserves stock under row locks; shipping deducts it; cancellation releases it.
- `place_order` is idempotent per `idempotency_key`; a transaction ID can be live only once per method.
- Order states: pending → confirmed → processing → shipped → delivered → returned; cancel before shipping.
- Guests are `customers` rows without `user_id`.

## Locations
8 divisions, 64 districts, 502 upazilas and 76 metropolitan thanas. This list was compiled from general knowledge plus 2026 news reports of newly approved upazilas; **check it against the current official government list before launch.** It is editable under Admin → Shipping.

## Changing the schema later
Add new numbered migration files; do not edit applied ones. New functions get no API access until granted explicitly.
