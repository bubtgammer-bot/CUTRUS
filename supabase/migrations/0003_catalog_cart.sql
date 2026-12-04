-- CUTRUS 0003: catalog read models, cart, shipping and coupon pricing.
create or replace function app.campaign_percent(p_product uuid) returns numeric language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(max(c.percent_off), 0) from campaigns c join products p on p.id = p_product
  where c.is_active and c.starts_at <= now() and (c.ends_at is null or c.ends_at > now())
    and (c.category_id is null or c.category_id in (
          with recursive up as (select id, parent_id from categories where id = p.category_id
            union all select k.id, k.parent_id from categories k join up on k.id = up.parent_id)
          select id from up))
    and (c.collection_id is null or exists (select 1 from collection_products cp where cp.collection_id = c.collection_id and cp.product_id = p.id)) $$;

-- The single source of truth for what a unit costs right now.
create or replace function app.unit_price(v public.product_variants) returns numeric language sql stable security definer set search_path = public, pg_temp as
$$ select least(coalesce(v.sale_price, v.price), round(v.price * (100 - app.campaign_percent(v.product_id)) / 100)) $$;

create or replace function app.category_tree(p_root int) returns setof int language sql stable security definer set search_path = public, pg_temp as $$
  with recursive t as (select id from categories where id = p_root
    union all select c.id from categories c join t on c.parent_id = t.id where c.is_visible)
  select id from t $$;

create or replace view app.product_cards as
select p.id, p.name, p.slug, p.category_id, p.brand_id, b.name as brand, c.name as category,
  p.is_featured, p.is_new, p.is_trending, p.is_seasonal, p.created_at, p.short_description, p.tags,
  v.variant_count, v.default_variant,
  v.price, v.regular_price, v.available,
  (select url from public.product_media m where m.product_id = p.id order by position, id limit 1) as image,
  (select url from public.product_media m where m.product_id = p.id order by position, id offset 1 limit 1) as hover_image,
  coalesce((select round(avg(rating),1) from public.reviews r where r.product_id = p.id and r.status='approved'),0) as rating,
  (select count(*) from public.reviews r where r.product_id = p.id and r.status='approved') as review_count,
  coalesce((select sum(i.quantity) from public.order_items i join public.orders o on o.id=i.order_id
            where i.product_id = p.id and o.status not in ('cancelled','returned')),0) as sold
from public.products p
left join public.brands b on b.id = p.brand_id
left join public.categories c on c.id = p.category_id
join lateral (
  select min(app.unit_price(x)) as price,
         (array_agg(x.price order by app.unit_price(x)))[1] as regular_price,
         sum(x.stock_on_hand - x.stock_reserved)::int as available, count(*)::int as variant_count,
         (array_agg(x.id order by (x.stock_on_hand - x.stock_reserved > 0) desc, x.position, x.sku))[1] as default_variant
  from public.product_variants x where x.product_id = p.id and x.is_active) v on v.price is not null
where p.status = 'active' and (c.id is null or c.is_visible);

create or replace function public.catalog_search(p jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  per int := least(greatest(coalesce((p->>'per')::int, 12), 1), 48);
  pg int := least(greatest(coalesce((p->>'page')::int, 1), 1), 1000);
  q text := nullif(trim(left(coalesce(p->>'q',''), 80)), '');
  cat int; col int; result jsonb;
begin
  if nullif(p->>'category','') is not null then select id into cat from categories where slug = p->>'category' and is_visible; cat := coalesce(cat, -1); end if;
  if nullif(p->>'collection','') is not null then select id into col from collections where slug = p->>'collection' and is_visible; col := coalesce(col, -1); end if;
  with f as (
    select k.* from app.product_cards k
    where (cat is null or k.category_id in (select app.category_tree(cat)))
      and (col is null or exists (select 1 from collection_products cp where cp.collection_id = col and cp.product_id = k.id))
      and (q is null or k.name ilike '%'||replace(replace(replace(q,'\','\\'),'%','\%'),'_','\_')||'%'
           or lower(k.brand) = lower(q) or lower(k.category) = lower(q)
           or exists (select 1 from product_variants v where v.product_id = k.id and upper(v.sku) = upper(q)))
      and (nullif(p->>'brand','') is null or k.brand_id in (select id from brands where slug = p->>'brand'))
      and (nullif(p->>'min','') is null or k.price >= (p->>'min')::numeric)
      and (nullif(p->>'max','') is null or k.price <= (p->>'max')::numeric)
      and (coalesce(p->>'stock','') <> '1' or k.available > 0)
      and (coalesce(p->>'sale','') <> '1' or k.price < k.regular_price)
      and (nullif(p->>'tag','') is null or p->>'tag' = any(k.tags))
      and (nullif(p->>'size','') is null or exists (select 1 from product_variants v where v.product_id=k.id and v.is_active and v.size = p->>'size'))
      and (nullif(p->>'color','') is null or exists (select 1 from product_variants v where v.product_id=k.id and v.is_active and v.color = p->>'color'))
      and (coalesce(p->>'flag','') <> 'new' or k.is_new)
      and (coalesce(p->>'flag','') <> 'featured' or k.is_featured)
      and (coalesce(p->>'flag','') <> 'trending' or k.is_trending)
      and (coalesce(p->>'flag','') <> 'seasonal' or k.is_seasonal)
      and (coalesce(p->>'flag','') <> 'best' or k.sold > 0)
  ), o as (
    select f.*, row_number() over (order by
      case when p->>'sort' = 'price_asc' then f.price end asc,
      case when p->>'sort' = 'price_desc' then f.price end desc,
      case when p->>'sort' = 'rating' then f.rating end desc,
      case when p->>'sort' = 'popular' or p->>'flag' = 'best' then f.sold end desc,
      f.created_at desc, f.id) as rn from f
  )
  select jsonb_build_object(
    'total', (select count(*) from f), 'page', pg, 'per', per,
    'items', coalesce((select jsonb_agg(to_jsonb(o) - 'rn' order by rn) from o where rn > (pg-1)*per and rn <= pg*per), '[]'))
  into result;
  return result;
end $$;

create or replace function public.catalog_facets() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id',id,'parent_id',parent_id,'name',name,'slug',slug,'description',description,'image_url',image_url,'is_featured',is_featured) order by position,name) from categories where is_visible),'[]'),
    'brands', coalesce((select jsonb_agg(jsonb_build_object('name',name,'slug',slug) order by name) from brands where is_visible),'[]'),
    'sizes', coalesce((select jsonb_agg(distinct v.size) from product_variants v join products p on p.id=v.product_id where p.status='active' and v.is_active and v.size<>''),'[]'),
    'tags', coalesce((select jsonb_agg(distinct t) from products p, unnest(p.tags) t where p.status='active'),'[]'),
    'colors', coalesce((select jsonb_agg(distinct v.color) from product_variants v join products p on p.id=v.product_id where p.status='active' and v.is_active and v.color<>''),'[]')) $$;

create or replace function public.site_chrome() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'settings', coalesce((select jsonb_object_agg(key,value) from settings where is_public),'{}'),
    'nav', coalesce((select jsonb_agg(to_jsonb(n) order by position,id) from nav_links n where is_active),'[]'),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id',id,'parent_id',parent_id,'name',name,'slug',slug) order by position,name) from categories where is_visible),'[]'),
    'announcement', (select to_jsonb(b) from banners b where placement='announcement' and is_active and coalesce(starts_at,now())<=now() and coalesce(ends_at,'infinity')>now() order by position limit 1)) $$;

create or replace function public.home_payload() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return jsonb_build_object(
    'banners', coalesce((select jsonb_agg(to_jsonb(b) order by position,id) from banners b where is_active and coalesce(starts_at,now())<=now() and coalesce(ends_at,'infinity')>now()),'[]'),
    'sections', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('items', case s.kind
        when 'new_arrivals' then public.catalog_search('{"flag":"new","per":8}')->'items'
        when 'best_sellers' then public.catalog_search('{"flag":"best","per":8}')->'items'
        when 'trending' then public.catalog_search('{"flag":"trending","per":8}')->'items'
        when 'featured' then public.catalog_search('{"flag":"featured","per":8}')->'items'
        when 'seasonal' then public.catalog_search('{"flag":"seasonal","per":8}')->'items'
        when 'offers' then public.catalog_search('{"sale":"1","per":8}')->'items'
        when 'categories' then coalesce((select jsonb_agg(to_jsonb(c) order by position,name) from categories c where is_visible and is_featured),'[]')
        when 'collections' then coalesce((select jsonb_agg(to_jsonb(c) order by position,name) from collections c where is_visible and is_featured),'[]')
        else '[]'::jsonb end) order by s.position, s.id) from home_sections s where s.is_active),'[]'));
end $$;

create or replace function public.product_detail(p_slug text) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare p products; card jsonb;
begin
  select to_jsonb(k) into card from app.product_cards k where slug = p_slug;
  if card is null then return null; end if;
  select * into p from products where slug = p_slug;
  return card || jsonb_build_object(
    'description', p.description, 'specifications', p.specifications,
    'video_url', p.video_url, 'model_url', p.model_url, 'seo_title', p.seo_title, 'seo_description', p.seo_description,
    'category_slug', (select slug from categories where id = p.category_id),
    'media', coalesce((select jsonb_agg(jsonb_build_object('url',url,'alt',alt) order by position,id) from product_media where product_id=p.id),'[]'),
    'variants', coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'sku',v.sku,'size',v.size,'color',v.color,'color_hex',v.color_hex,
        'price',app.unit_price(v),'regular_price',v.price,'available',v.stock_on_hand-v.stock_reserved) order by v.position, v.sku)
        from product_variants v where v.product_id=p.id and v.is_active),'[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r) order by created_at desc) from (select author,rating,title,body,verified_purchase,created_at from reviews where product_id=p.id and status='approved' order by created_at desc limit 20) r),'[]'),
    'related', coalesce((select jsonb_agg(to_jsonb(k)) from (select * from app.product_cards where category_id=p.category_id and id<>p.id order by created_at desc limit 4) k),'[]'),
    'recommended', coalesce((select jsonb_agg(to_jsonb(k)) from (select * from app.product_cards where id<>p.id and category_id is distinct from p.category_id order by sold desc, is_featured desc, created_at desc limit 4) k),'[]'));
end $$;

create or replace function public.products_by_slugs(p_slugs text[]) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(to_jsonb(k) order by array_position(p_slugs, k.slug)),'[]') from app.product_cards k where k.slug = any(p_slugs[1:12]) $$;

create or replace function public.collection_get(p_slug text) returns jsonb language sql stable security definer set search_path = public, pg_temp as
$$ select to_jsonb(c) from collections c where slug = p_slug and is_visible $$;

-- ───────── Cart ─────────
-- A guest cart is addressed by an unguessable token; a signed-in cart by the user id.
create or replace function app.cart_resolve(p_token uuid, p_create boolean) returns public.carts
language plpgsql security definer set search_path = public, pg_temp as $$
declare c carts; g carts; uid uuid := auth.uid();
begin
  if uid is not null then
    select * into c from carts where user_id = uid;
    select * into g from carts where token = p_token and user_id is null;
    if g.id is not null then
      if c.id is null then update carts set user_id = uid where id = g.id returning * into c;
      else
        insert into cart_items(cart_id, variant_id, quantity) select c.id, variant_id, quantity from cart_items where cart_id = g.id
        on conflict (cart_id, variant_id) do update set quantity = least(20, cart_items.quantity + excluded.quantity);
        delete from carts where id = g.id;
      end if;
    end if;
    if c.id is null and p_create then insert into carts(user_id) values (uid) returning * into c; end if;
  else
    select * into c from carts where token = p_token and user_id is null;
    if c.id is null and p_create then insert into carts default values returning * into c; end if;
  end if;
  return c;
end $$;

create or replace function app.cart_json(c public.carts) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with l as (
    select v.id as variant_id, p.name, p.slug, v.sku, concat_ws(' / ', nullif(v.color,''), nullif(v.size,'')) as variant_label,
      (select url from product_media m where m.product_id=p.id order by position,id limit 1) as image,
      i.quantity, app.unit_price(v) as unit_price, v.price as regular_price,
      case when p.status='active' and v.is_active then v.stock_on_hand - v.stock_reserved else 0 end as available, i.added_at
    from cart_items i join product_variants v on v.id=i.variant_id join products p on p.id=v.product_id where i.cart_id = c.id)
  select jsonb_build_object('token', c.token,
    'items', coalesce(jsonb_agg(to_jsonb(l) || jsonb_build_object('line_total', unit_price*quantity) order by added_at, sku),'[]'),
    'count', coalesce(sum(quantity),0),
    'subtotal', coalesce(sum(unit_price*quantity),0),
    'savings', coalesce(sum((regular_price-unit_price)*quantity),0)) from l $$;

create or replace function public.cart_get(p_token uuid default null) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare c carts;
begin c := app.cart_resolve(p_token, false);
  if c.id is null then return '{"token":null,"items":[],"count":0,"subtotal":0,"savings":0}'; end if;
  return app.cart_json(c); end $$;

-- p_mode: 'add' increments, 'set' replaces; quantity 0 removes.
create or replace function public.cart_update(p_token uuid, p_variant uuid, p_quantity int, p_mode text default 'add') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c carts; v product_variants; cur int; want int; avail int;
begin
  if p_quantity is null or p_quantity < 0 or p_quantity > 20 then perform app.fail('Choose a quantity between 1 and 20'); end if;
  c := app.cart_resolve(p_token, true);
  select quantity into cur from cart_items where cart_id=c.id and variant_id=p_variant;
  want := case when p_mode='add' then coalesce(cur,0)+p_quantity else p_quantity end;
  if want = 0 then delete from cart_items where cart_id=c.id and variant_id=p_variant;
  else
    select x.* into v from product_variants x join products p on p.id=x.product_id where x.id=p_variant and x.is_active and p.status='active';
    if v.id is null then perform app.fail('This item is no longer available'); end if;
    avail := v.stock_on_hand - v.stock_reserved;
    if want > avail then perform app.fail(case when avail <= 0 then 'This item is out of stock' else format('Only %s left in stock', avail) end); end if;
    if want > 20 then perform app.fail('A maximum of 20 per item is allowed'); end if;
    if cur is null and (select count(*) from cart_items where cart_id=c.id) >= 50 then perform app.fail('Your bag is full'); end if;
    insert into cart_items(cart_id,variant_id,quantity) values (c.id,p_variant,want)
    on conflict (cart_id,variant_id) do update set quantity=excluded.quantity;
  end if;
  update carts set updated_at=now() where id=c.id;
  return app.cart_json(c);
end $$;

-- ───────── Shipping & coupons ─────────
create or replace function app.zone_for(p_upazila int) returns int language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(u.zone_id, d.zone_id, (select id from shipping_zones where is_default))
  from upazilas u join districts d on d.id=u.district_id join divisions v on v.id=d.division_id
  where u.id=p_upazila and u.is_active and d.is_active and v.is_active $$;

create or replace function app.shipping_fee(m public.shipping_methods, p_goods numeric) returns numeric language sql immutable as
$$ select case when m.free_over is not null and p_goods >= m.free_over then 0 else m.charge end $$;

create or replace function public.shipping_options(p_upazila int, p_subtotal numeric default 0) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'fee',app.shipping_fee(m,p_subtotal),'eta_min_days',m.eta_min_days,'eta_max_days',m.eta_max_days,'cod_allowed',m.cod_allowed) order by m.position,m.charge),'[]')
  from shipping_methods m where m.is_active and m.zone_id = app.zone_for(p_upazila) $$;

create or replace function app.coupon_discount(p_code text, p_subtotal numeric, p_shipping numeric, p_phone text, p_lock boolean,
  out coupon_id int, out discount numeric) language plpgsql security definer set search_path = public, pg_temp as $$
declare c coupons;
begin
  if p_lock then select * into c from coupons where code = upper(trim(p_code)) for update;
  else select * into c from coupons where code = upper(trim(p_code)); end if;
  if c.id is null or not c.is_active or c.starts_at > now() or (c.ends_at is not null and c.ends_at <= now()) then perform app.fail('This coupon is not valid'); end if;
  if p_subtotal < c.min_subtotal then perform app.fail(format('This coupon needs a minimum order of ৳%s', trunc(c.min_subtotal))); end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then perform app.fail('This coupon has been fully used'); end if;
  if p_phone is not null and c.per_phone_limit is not null and
     (select count(*) from coupon_redemptions r where r.coupon_id=c.id and r.phone=p_phone and not r.released) >= c.per_phone_limit
  then perform app.fail('You have already used this coupon'); end if;
  coupon_id := c.id;
  discount := case c.kind when 'percent' then round(p_subtotal*c.value/100) when 'fixed' then c.value else p_shipping end;
  if c.max_discount is not null then discount := least(discount, c.max_discount); end if;
  discount := least(discount, case when c.kind='free_shipping' then p_shipping else p_subtotal end);
end $$;

create or replace function public.checkout_quote(p_token uuid, p_upazila int default null, p_method int default null, p_coupon text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c carts; j jsonb; sub numeric; m shipping_methods; fee numeric := null; disc numeric := 0; err text;
begin
  c := app.cart_resolve(p_token, false);
  if c.id is null then j := public.cart_get(null); else j := app.cart_json(c); end if;
  sub := (j->>'subtotal')::numeric;
  if p_upazila is not null and p_method is not null then
    select * into m from shipping_methods where id=p_method and is_active and zone_id=app.zone_for(p_upazila);
    if m.id is not null then fee := app.shipping_fee(m, sub); end if;
  end if;
  if nullif(trim(p_coupon),'') is not null then
    perform app.rate_limit('coupon:'||coalesce(c.token::text,'none'), 20, interval '10 minutes');
    begin select d.discount into disc from app.coupon_discount(p_coupon, sub, coalesce(fee,0), null, false) d;
    exception when sqlstate 'P0001' then err := sqlerrm; disc := 0; end;
  end if;
  return j || jsonb_build_object('shipping_fee', fee, 'discount', disc, 'coupon_error', err, 'total', sub - disc + coalesce(fee,0),
    'shipping_options', case when p_upazila is null then '[]'::jsonb else public.shipping_options(p_upazila, sub) end,
    'payment_methods', coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'kind',kind,'account_number',account_number,'instructions',instructions) order by position) from payment_methods where is_active),'[]'));
end $$;
