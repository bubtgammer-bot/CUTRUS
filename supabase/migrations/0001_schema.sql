-- CUTRUS 0001: core schema. Money is numeric(12,2) BDT. All writes go through functions (see 0002+).
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists app;

-- ───────── Access control ─────────
create table public.admin_roles (key text primary key, name text not null, description text not null default '');
create table public.role_permissions (
  role_key text not null references public.admin_roles(key) on delete cascade,
  permission text not null,
  primary key (role_key, permission));
create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null, display_name text not null default '',
  role_key text not null references public.admin_roles(key),
  is_active boolean not null default true,
  muted_kinds text[] not null default '{}',
  created_at timestamptz not null default now());

-- ───────── Customers (user_id null = guest) ─────────
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null default '', phone text, email text,
  tags text[] not null default '{}', notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index customers_guest_phone on public.customers(phone) where user_id is null;
create index customers_created on public.customers(created_at desc);

-- ───────── Geography & shipping ─────────
create table public.shipping_zones (
  id serial primary key, name text not null unique, is_default boolean not null default false);
create unique index one_default_zone on public.shipping_zones(is_default) where is_default;
create table public.divisions (id serial primary key, name text not null unique, is_active boolean not null default true);
create table public.districts (
  id serial primary key, division_id int not null references public.divisions(id),
  name text not null unique, zone_id int references public.shipping_zones(id) on delete set null,
  is_active boolean not null default true);
create table public.upazilas (
  id serial primary key, district_id int not null references public.districts(id),
  name text not null, kind text not null default 'upazila' check (kind in ('upazila','thana')),
  zone_id int references public.shipping_zones(id) on delete set null,
  is_active boolean not null default true,
  unique (district_id, name));
create table public.shipping_methods (
  id serial primary key, zone_id int not null references public.shipping_zones(id) on delete cascade,
  name text not null, charge numeric(12,2) not null check (charge >= 0),
  free_over numeric(12,2) check (free_over >= 0),
  eta_min_days int not null default 1, eta_max_days int not null default 3,
  cod_allowed boolean not null default true, courier text not null default '',
  is_active boolean not null default true, position int not null default 0,
  check (eta_max_days >= eta_min_days));

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  label text not null default 'Home', recipient text not null, phone text not null,
  upazila_id int not null references public.upazilas(id),
  address_line text not null, postcode text, is_default boolean not null default false,
  created_at timestamptz not null default now());
create index on public.customer_addresses(customer_id);

-- ───────── Catalog ─────────
create table public.categories (
  id serial primary key, parent_id int references public.categories(id) on delete restrict,
  name text not null, slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '', image_url text, position int not null default 0,
  is_visible boolean not null default true, is_featured boolean not null default false);
create index on public.categories(parent_id);
create table public.brands (
  id serial primary key, name text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_url text, is_visible boolean not null default true);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id int references public.categories(id) on delete restrict,
  brand_id int references public.brands(id) on delete set null,
  short_description text not null default '', description text not null default '',
  specifications jsonb not null default '{}', tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','archived')),
  is_featured boolean not null default false, is_new boolean not null default false,
  is_trending boolean not null default false, is_seasonal boolean not null default false,
  video_url text, model_url text, seo_title text, seo_description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.products(status, created_at desc);
create index on public.products(category_id);
create index on public.products(brand_id);
create index products_name_trgm on public.products using gin (name extensions.gin_trgm_ops);
create table public.product_media (
  id serial primary key, product_id uuid not null references public.products(id) on delete cascade,
  url text not null, alt text not null default '', position int not null default 0);
create index on public.product_media(product_id, position);
-- Inventory lives on the variant: one row = one stock keeping unit.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique, size text not null default '', color text not null default '', color_hex text,
  price numeric(12,2) not null check (price > 0),
  sale_price numeric(12,2) check (sale_price > 0),
  stock_on_hand int not null default 0 check (stock_on_hand >= 0),
  stock_reserved int not null default 0 check (stock_reserved >= 0),
  low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
  is_active boolean not null default true, position int not null default 0,
  check (stock_reserved <= stock_on_hand),
  check (sale_price is null or sale_price < price),
  unique (product_id, size, color));
create index on public.product_variants(product_id);
create table public.inventory_movements (
  id bigserial primary key, variant_id uuid not null references public.product_variants(id) on delete cascade,
  kind text not null check (kind in ('initial','adjustment','reserve','release','sale','restock')),
  on_hand_delta int not null default 0, reserved_delta int not null default 0,
  reason text not null default '', order_id uuid, actor uuid,
  created_at timestamptz not null default now());
create index on public.inventory_movements(variant_id, created_at desc);
create table public.collections (
  id serial primary key, name text not null, slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '', image_url text,
  is_featured boolean not null default false, is_visible boolean not null default true, position int not null default 0);
create table public.collection_products (
  collection_id int not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  position int not null default 0, primary key (collection_id, product_id));

-- ───────── Marketing ─────────
create table public.campaigns (
  id serial primary key, name text not null,
  percent_off numeric(5,2) not null check (percent_off > 0 and percent_off <= 90),
  category_id int references public.categories(id) on delete cascade,
  collection_id int references public.collections(id) on delete cascade,
  starts_at timestamptz not null default now(), ends_at timestamptz,
  is_active boolean not null default true);
create table public.coupons (
  id serial primary key, code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,32}$'),
  kind text not null check (kind in ('percent','fixed','free_shipping')),
  value numeric(12,2) not null default 0 check (value >= 0),
  min_subtotal numeric(12,2) not null default 0, max_discount numeric(12,2),
  starts_at timestamptz not null default now(), ends_at timestamptz,
  usage_limit int, per_phone_limit int default 1, used_count int not null default 0,
  is_active boolean not null default true,
  check (kind <> 'percent' or value <= 90));

-- ───────── Cart & wishlist ─────────
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now());
create table public.cart_items (
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity between 1 and 20),
  added_at timestamptz not null default now(), primary key (cart_id, variant_id));
create table public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, product_id));

-- ───────── Orders & payments ─────────
create table public.payment_methods (
  code text primary key, name text not null,
  kind text not null check (kind in ('cod','manual','gateway')),
  account_number text not null default '', instructions text not null default '',
  is_active boolean not null default false, position int not null default 0);
create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  access_token uuid not null unique default gen_random_uuid(),
  idempotency_key uuid not null unique,
  request_hash text not null,
  customer_id uuid not null references public.customers(id),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null, phone text not null, email text,
  upazila_id int not null references public.upazilas(id),
  division_name text not null, district_name text not null, upazila_name text not null,
  address_line text not null, postcode text, customer_note text not null default '',
  shipping_method_id int references public.shipping_methods(id) on delete set null,
  shipping_method_name text not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  shipping_fee numeric(12,2) not null check (shipping_fee >= 0),
  total numeric(12,2) not null check (total >= 0),
  coupon_code text,
  payment_method text not null references public.payment_methods(code),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','submitted','paid','rejected','partially_refunded','refunded')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled','returned')),
  courier text not null default '', tracking_code text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (total = subtotal - discount + shipping_fee));
create index on public.orders(created_at desc);
create index on public.orders(status, created_at desc);
create index on public.orders(customer_id);
create index on public.orders(user_id);
create index on public.orders(phone);
create table public.order_items (
  id serial primary key, order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null, variant_label text not null default '', sku text not null, image_url text,
  unit_price numeric(12,2) not null, quantity int not null check (quantity > 0),
  line_total numeric(12,2) not null);
create index on public.order_items(order_id);
create index on public.order_items(product_id);
create table public.order_events (
  id bigserial primary key, order_id uuid not null references public.orders(id) on delete cascade,
  message text not null, is_public boolean not null default false, actor uuid,
  created_at timestamptz not null default now());
create index on public.order_events(order_id, created_at);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null references public.payment_methods(code),
  amount numeric(12,2) not null check (amount > 0),
  status text not null check (status in ('pending','submitted','paid','rejected','failed')),
  trx_ref text, sender_number text, provider_ref text,
  reviewed_by uuid, reviewed_at timestamptz, review_note text not null default '',
  created_at timestamptz not null default now());
create index on public.payments(order_id);
create index on public.payments(status, created_at desc);
-- A transaction reference can only be live once per method.
create unique index payments_trx_unique on public.payments(method, upper(trx_ref))
  where trx_ref is not null and status in ('submitted','paid');
create unique index payments_provider_unique on public.payments(method, provider_ref) where provider_ref is not null;
create table public.payment_events (
  id bigserial primary key, payment_id uuid not null references public.payments(id) on delete cascade,
  status text not null, note text not null default '', actor uuid, created_at timestamptz not null default now());
create table public.refunds (
  id serial primary key, order_id uuid not null references public.orders(id),
  amount numeric(12,2) not null check (amount > 0), method text not null, reference text not null,
  reason text not null default '', created_by uuid, created_at timestamptz not null default now(),
  unique (order_id, reference));
create table public.coupon_redemptions (
  coupon_id int not null references public.coupons(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  phone text not null, discount numeric(12,2) not null, released boolean not null default false,
  created_at timestamptz not null default now(), primary key (coupon_id, order_id));
create table public.order_requests (
  id serial primary key, order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('cancel','return')),
  reason text not null, status text not null default 'open' check (status in ('open','approved','rejected','completed')),
  resolution text not null default '', created_at timestamptz not null default now(), resolved_at timestamptz);
create unique index one_open_request on public.order_requests(order_id, kind) where status in ('open','approved');

-- ───────── Engagement & content ─────────
create table public.reviews (
  id serial primary key, product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, author text not null,
  rating int not null check (rating between 1 and 5), title text not null default '', body text not null default '',
  verified_purchase boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), unique (product_id, user_id));
create table public.support_messages (
  id serial primary key, user_id uuid references auth.users(id) on delete set null,
  name text not null, email text, phone text, subject text not null, message text not null,
  status text not null default 'new' check (status in ('new','read','replied','closed')),
  internal_note text not null default '', reply text not null default '',
  created_at timestamptz not null default now());
create index on public.support_messages(status, created_at desc);
create table public.newsletter_subscribers (
  id serial primary key, email text not null unique, status text not null default 'subscribed'
  check (status in ('subscribed','unsubscribed')), created_at timestamptz not null default now());
create table public.banners (
  id serial primary key, placement text not null check (placement in ('hero','promo','editorial','announcement')),
  eyebrow text not null default '', title text not null, body text not null default '', image_url text,
  badge text not null default '', cta_label text not null default '', cta_href text not null default '' check (cta_href = '' or cta_href ~ '^(/|https://)'),
  position int not null default 0, is_active boolean not null default true,
  starts_at timestamptz, ends_at timestamptz);
create table public.home_sections (
  id serial primary key,
  kind text not null check (kind in ('categories','new_arrivals','best_sellers','trending','featured','seasonal','offers','collections','promo','editorial','trust','newsletter','intro')),
  eyebrow text not null default '', title text not null default '', body text not null default '',
  position int not null default 0, is_active boolean not null default true);
create table public.pages (
  id serial primary key, slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null, body text not null default '', seo_description text not null default '',
  is_published boolean not null default true, updated_at timestamptz not null default now());
create table public.nav_links (
  id serial primary key, location text not null check (location in ('header','footer')),
  group_label text not null default '', label text not null,
  href text not null check (href ~ '^(/|https://)'), position int not null default 0, is_active boolean not null default true);

-- ───────── Operations ─────────
create table public.settings (key text primary key, value text not null default '', label text not null,
  group_name text not null default 'general', is_public boolean not null default false);
create table public.notifications (
  id bigserial primary key, kind text not null, title text not null, body text not null default '',
  href text not null default '', permission text not null, is_read boolean not null default false,
  created_at timestamptz not null default now());
create table public.audit_logs (
  id bigserial primary key, actor uuid, actor_email text, action text not null,
  entity text not null, entity_id text, detail jsonb not null default '{}',
  created_at timestamptz not null default now());
create index on public.audit_logs(created_at desc);
create table app.rate_limits (key text not null, window_start timestamptz not null, hits int not null default 1,
  primary key (key, window_start));
