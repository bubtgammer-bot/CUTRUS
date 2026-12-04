-- CUTRUS 0006: admin command center. Every function checks the caller's permission.
create or replace function public.admin_me() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('email',s.email,'name',coalesce(nullif(s.display_name,''),split_part(s.email,'@',1)),'role',r.name,
    'permissions',coalesce((select jsonb_agg(permission) from role_permissions where role_key=s.role_key),'[]'),
    'muted',to_jsonb(s.muted_kinds),
    'unread',(select count(*) from notifications n where not is_read and app.has_perm(n.permission) and not n.kind = any(s.muted_kinds)),
    'new_messages',case when app.has_perm('support.manage') then (select count(*) from support_messages where status='new') else 0 end,
    'to_verify',case when app.has_perm('payments.manage') then (select count(*) from payments where status='submitted') else 0 end)
  from staff s join admin_roles r on r.key=s.role_key where s.user_id=auth.uid() and s.is_active $$;

-- Each staff member chooses which alert kinds they see. Permissions still apply.
create or replace function public.admin_prefs_save(p_muted text[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('dashboard.view');
  if not coalesce(p_muted,'{}') <@ array['order','payment','request','stock','review','support'] then perform app.fail('Unknown notification type'); end if;
  update staff set muted_kinds=coalesce(p_muted,'{}') where user_id=auth.uid();
end $$;

create or replace function app.day(t timestamptz) returns date language sql immutable as $$ select (t at time zone 'Asia/Dhaka')::date $$;

create or replace function public.admin_dashboard(p_from date default null, p_to date default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare t date := app.day(now()); f date; e date; result jsonb; money boolean;
begin
  perform app.require_perm('dashboard.view');
  e := coalesce(p_to, t); f := greatest(coalesce(p_from, e - 29), e - 730);
  if f > e then f := e; end if;
  money := app.has_perm('reports.view');
  with o as (select *, app.day(created_at) d from orders where app.day(created_at) between f and e),
  income as (select app.day(reviewed_at) d, amount from payments where status='paid' and reviewed_at is not null
             union all select app.day(created_at), amount from payments where status='paid' and reviewed_at is null),
  outgo as (select app.day(created_at) d, amount from refunds),
  days as (select g::date d from generate_series(f, e, interval '1 day') g)
  select jsonb_build_object('from',f,'to',e,'can_see_money',money,
    'revenue', case when money then (select coalesce(sum(amount),0) from income where d between f and e) - (select coalesce(sum(amount),0) from outgo where d between f and e) end,
    'revenue_today', case when money then (select coalesce(sum(amount),0) from income where d=t) - (select coalesce(sum(amount),0) from outgo where d=t) end,
    'orders',(select count(*) from o),
    'pending',(select count(*) from orders where status='pending'),
    'completed',(select count(*) from o where status='delivered'),
    'cancelled',(select count(*) from o where status='cancelled'),
    'aov',(select coalesce(round(avg(total)),0) from o where status not in ('cancelled','returned')),
    'customers',(select count(*) from customers),
    'new_customers',(select count(*) from customers where app.day(created_at) between f and e),
    'products',(select count(*) from products where status<>'archived'),
    'active_products',(select count(*) from products where status='active'),
    'inventory',(select jsonb_build_object('units',coalesce(sum(stock_on_hand),0),'reserved',coalesce(sum(stock_reserved),0),'skus',count(*),
        'low',count(*) filter (where stock_on_hand-stock_reserved between 1 and low_stock_threshold),
        'out',count(*) filter (where stock_on_hand-stock_reserved<=0)) from product_variants v where is_active and exists (select 1 from products p where p.id=v.product_id and p.status='active')),
    'to_verify',(select count(*) from payments where status='submitted'),
    'refunds',case when money then (select jsonb_build_object('count',count(*),'amount',coalesce(sum(amount),0)) from refunds where app.day(created_at) between f and e) end,
    'series',(select jsonb_agg(jsonb_build_object('date',days.d,
        'revenue', case when money then (select coalesce(sum(amount),0) from income i where i.d=days.d) - (select coalesce(sum(amount),0) from outgo x where x.d=days.d) else 0 end,
        'orders',(select count(*) from o where o.d=days.d and o.status not in ('cancelled')),
        'cancelled',(select count(*) from o where o.d=days.d and o.status='cancelled'),
        'customers',(select count(*) from customers c where app.day(c.created_at)=days.d)) order by days.d) from days),
    'by_status',(select coalesce(jsonb_object_agg(status,n),'{}') from (select status,count(*) n from o group by status) s),
    'by_method',case when money then (select coalesce(jsonb_agg(x order by x.amount desc),'[]') from (select m.name, count(*) as orders, sum(o.total) as amount,
        count(*) filter (where o.payment_status='paid') as paid from o join payment_methods m on m.code=o.payment_method where o.status<>'cancelled' group by m.name) x) else '[]' end,
    'top_products',(select coalesce(jsonb_agg(x),'[]') from (select i.product_name as name, max(i.image_url) as image, sum(i.quantity) as units, sum(i.line_total) as sales
        from order_items i join o on o.id=i.order_id where o.status not in ('cancelled','returned') group by i.product_name order by units desc, sales desc limit 6) x),
    'low_stock',(select coalesce(jsonb_agg(x),'[]') from (select v.id, p.name, v.sku, v.stock_on_hand-v.stock_reserved as available from product_variants v join products p on p.id=v.product_id
        where v.is_active and p.status='active' and v.stock_on_hand-v.stock_reserved<=v.low_stock_threshold order by available, p.name limit 8) x),
    'recent_orders', case when app.has_perm('orders.manage') then (select coalesce(jsonb_agg(x),'[]') from (select id,order_number,customer_name,total,status,payment_status,created_at from orders order by created_at desc limit 6) x) else '[]' end,
    'activity',(select coalesce(jsonb_agg(x),'[]') from (select e.message, o2.order_number, e.created_at from order_events e join orders o2 on o2.id=e.order_id order by e.created_at desc, e.id desc limit 7) x))
  into result;
  return result;
end $$;

create or replace function app.like(q text) returns text language sql immutable as
$$ select '%'||replace(replace(replace(trim(left(coalesce(q,''),80)),'\','\\'),'%','\%'),'_','\_')||'%' $$;

-- Paged lists for the bespoke admin screens. p: {q, status, payment, page, id}
create or replace function public.admin_query(p_view text, p jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare per int := 20; pg int := greatest(coalesce((p->>'page')::int,1),1); q text := app.like(p->>'q'); st text := nullif(p->>'status',''); base text; perm text; r jsonb;
begin
  case p_view
    when 'orders' then perm:='orders.manage'; base := $q$select id,order_number,customer_name,phone,district_name,total,status,payment_status,payment_method,created_at from orders
      where (order_number ilike $1 or customer_name ilike $1 or phone ilike $1) and ($2 is null or status=$2) and (nullif($3->>'payment','') is null or payment_status=$3->>'payment')
      and (nullif($3->>'customer','') is null or customer_id=($3->>'customer')::uuid) order by created_at desc$q$;
    when 'requests' then perm:='orders.manage'; base := $q$select r.*, o.order_number, o.customer_name, o.id as order_id from order_requests r join orders o on o.id=r.order_id
      where (o.order_number ilike $1) and ($2 is null or r.status=$2) order by r.created_at desc$q$;
    when 'payments' then perm:='payments.manage'; base := $q$select x.id,x.method,x.amount,x.status,x.trx_ref,x.sender_number,x.provider_ref,x.review_note,x.created_at,x.reviewed_at,o.id as order_id,o.order_number,o.customer_name,
      (select jsonb_agg(jsonb_build_object('status',e.status,'note',e.note,'at',e.created_at) order by e.id) from payment_events e where e.payment_id=x.id) as history
      from payments x join orders o on o.id=x.order_id where (o.order_number ilike $1 or coalesce(x.trx_ref,'') ilike $1) and ($2 is null or x.status=$2) order by (x.status='submitted') desc, x.created_at desc$q$;
    when 'refunds' then perm:='payments.manage'; base := $q$select r.*, o.order_number from refunds r join orders o on o.id=r.order_id where (o.order_number ilike $1 or r.reference ilike $1) and $2 is null order by r.created_at desc$q$;
    when 'customers' then perm:='customers.manage'; base := $q$select c.id,c.full_name,c.phone,c.email,c.tags,c.user_id is not null as registered,c.created_at,
      count(o.id) filter (where o.status not in ('cancelled','returned')) as orders, coalesce(sum(o.total) filter (where o.status not in ('cancelled','returned')),0) as spent, max(o.created_at) as last_order,
      case when count(o.id) filter (where o.status='delivered')>=5 then 'loyal' when count(o.id) filter (where o.status not in ('cancelled','returned'))>=2 then 'repeat'
           when count(o.id) filter (where o.status not in ('cancelled','returned'))=1 then 'new buyer' else 'no purchase' end as segment
      from customers c left join orders o on o.customer_id=c.id where (c.full_name ilike $1 or coalesce(c.phone,'') ilike $1 or coalesce(c.email,'') ilike $1) and ($2 is null or $2=any(c.tags) or ($2='registered' and c.user_id is not null) or ($2='guest' and c.user_id is null))
      group by c.id order by c.created_at desc$q$;
    when 'products' then perm:='products.manage'; base := $q$select p.id,p.name,p.slug,p.status,p.is_featured,c.name as category,
      (select url from product_media m where m.product_id=p.id order by position,id limit 1) as image,
      (select min(price) from product_variants v where v.product_id=p.id) as price,
      (select coalesce(sum(stock_on_hand-stock_reserved),0) from product_variants v where v.product_id=p.id and is_active) as available,
      (select count(*) from product_variants v where v.product_id=p.id) as variants
      from products p left join categories c on c.id=p.category_id where (p.name ilike $1 or exists (select 1 from product_variants v where v.product_id=p.id and v.sku ilike $1)) and ($2 is null or p.status=$2) order by p.updated_at desc, p.name$q$;
    when 'inventory' then perm:='inventory.manage'; base := $q$select v.id,p.name,p.id as product_id,v.sku,concat_ws(' / ',nullif(v.color,''),nullif(v.size,'')) as label,v.stock_on_hand,v.stock_reserved,v.stock_on_hand-v.stock_reserved as available,v.low_stock_threshold
      from product_variants v join products p on p.id=v.product_id where p.status<>'archived' and (p.name ilike $1 or v.sku ilike $1)
      and ($2 is null or ($2='low' and v.stock_on_hand-v.stock_reserved between 1 and v.low_stock_threshold) or ($2='out' and v.stock_on_hand-v.stock_reserved<=0)) order by available, p.name, v.sku$q$;
    when 'movements' then perm:='inventory.manage'; base := $q$select m.id,p.name,v.sku,m.kind,m.on_hand_delta,m.reserved_delta,m.reason,m.created_at,s.email as actor from inventory_movements m
      join product_variants v on v.id=m.variant_id join products p on p.id=v.product_id left join staff s on s.user_id=m.actor where (p.name ilike $1 or v.sku ilike $1) and ($2 is null or m.kind=$2) order by m.id desc$q$;
    when 'audit' then perm:='audit.view'; base := $q$select * from audit_logs where (action ilike $1 or coalesce(actor_email,'') ilike $1 or entity ilike $1) and $2 is null order by id desc$q$;
    when 'notifications' then perm:='dashboard.view'; base := $q$select * from notifications where title ilike $1 and ($2 is null or not is_read) and app.has_perm(permission) and not kind = any(coalesce((select muted_kinds from staff where user_id=auth.uid()),'{}')) order by id desc$q$;
    else perform app.fail('Unknown view');
  end case;
  perform app.require_perm(perm);
  execute format('with f as (%s), n as (select f.*, row_number() over () as _n from f) select jsonb_build_object(''total'',(select count(*) from f),''page'',$4,''per'',$5,''items'',coalesce((select jsonb_agg(to_jsonb(n)-''_n'' order by _n) from n where _n>($4-1)*$5 and _n<=$4*$5),''[]''))', base)
    into r using q, st, p, pg, per;
  return r;
end $$;

create or replace function public.admin_order(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare o orders;
begin
  perform app.require_perm('orders.manage');
  select * into o from orders where id=p_id;
  if o.id is null then return null; end if;
  return app.order_json(o,true) || jsonb_build_object('customer_orders',(select count(*) from orders where customer_id=o.customer_id));
end $$;

create or replace function public.admin_customer(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c customers;
begin
  perform app.require_perm('customers.manage');
  select * into c from customers where id=p_id;
  if c.id is null then return null; end if;
  return to_jsonb(c) || jsonb_build_object(
    'orders',coalesce((select jsonb_agg(x) from (select id,order_number,total,status,payment_status,created_at from orders where customer_id=c.id order by created_at desc limit 50) x),'[]'),
    'purchases',coalesce((select jsonb_agg(x) from (select i.product_name,sum(i.quantity) as units,sum(i.line_total) as spent from order_items i join orders o on o.id=i.order_id where o.customer_id=c.id and o.status not in ('cancelled','returned') group by 1 order by 2 desc limit 20) x),'[]'),
    'support',coalesce((select jsonb_agg(x) from (select id,subject,status,created_at from support_messages s where (c.user_id is not null and s.user_id=c.user_id) or (c.email is not null and s.email=c.email) or (c.phone is not null and s.phone=c.phone) order by created_at desc limit 20) x),'[]'),
    'addresses',coalesce((select jsonb_agg(x) from (select a.recipient,a.phone,a.address_line,u.name as upazila,d.name as district from customer_addresses a join upazilas u on u.id=a.upazila_id join districts d on d.id=u.district_id where a.customer_id=c.id) x),'[]'));
end $$;

create or replace function public.admin_customer_save(p_id uuid, p_notes text, p_tags text[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('customers.manage');
  update customers set notes=left(coalesce(p_notes,''),4000), tags=coalesce(p_tags,'{}'), updated_at=now() where id=p_id;
  perform app.audit('customer.update','customer',p_id::text);
end $$;

-- ───────── Product studio ─────────
create or replace function public.admin_product(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('products.manage');
  return jsonb_build_object(
    'product',(select to_jsonb(p) from products p where id=p_id),
    'variants',coalesce((select jsonb_agg(to_jsonb(v) order by position,sku) from product_variants v where product_id=p_id),'[]'),
    'media',coalesce((select jsonb_agg(jsonb_build_object('url',url,'alt',alt) order by position,id) from product_media where product_id=p_id),'[]'),
    'collection_ids',coalesce((select jsonb_agg(collection_id) from collection_products where product_id=p_id),'[]'),
    'categories',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'parent_id',parent_id) order by position,name) from categories),'[]'),
    'brands',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name) from brands),'[]'),
    'collections',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name) from collections),'[]'));
end $$;

create or replace function public.admin_product_save(p jsonb) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare pid uuid := nullif(p->>'id','')::uuid; r products; v jsonb; vid uuid; keep uuid[] := '{}'; idx int := 0; st int;
begin
  perform app.require_perm('products.manage');
  r := jsonb_populate_record(null::products, p - 'id');
  if length(trim(coalesce(r.name,'')))<2 then perform app.fail('Give the product a name'); end if;
  if coalesce(r.slug,'') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then perform app.fail('The URL slug may use lowercase letters, numbers and hyphens'); end if;
  if jsonb_array_length(coalesce(p->'variants','[]'))=0 then perform app.fail('Add at least one variant with a SKU and price'); end if;
  begin
    if pid is null then
      insert into products(name,slug) values (trim(r.name),r.slug) returning id into pid;
    end if;
    update products set name=trim(r.name), slug=r.slug, category_id=r.category_id, brand_id=r.brand_id,
      short_description=coalesce(r.short_description,''), description=coalesce(r.description,''), specifications=coalesce(r.specifications,'{}'),
      tags=coalesce(r.tags,'{}'), status=coalesce(r.status,'draft'), is_featured=coalesce(r.is_featured,false), is_new=coalesce(r.is_new,false),
      is_trending=coalesce(r.is_trending,false), is_seasonal=coalesce(r.is_seasonal,false), video_url=nullif(r.video_url,''), model_url=nullif(r.model_url,''),
      seo_title=nullif(r.seo_title,''), seo_description=nullif(r.seo_description,''), updated_at=now() where id=pid;
    if not found then perform app.fail('Product not found'); end if;
    for v in select * from jsonb_array_elements(p->'variants') loop
      vid := nullif(v->>'id','')::uuid; idx := idx+1;
      if length(trim(coalesce(v->>'sku','')))<2 then perform app.fail('Every variant needs a SKU'); end if;
      if vid is null then
        st := coalesce(nullif(v->>'stock','')::int,0);
        insert into product_variants(product_id,sku,size,color,color_hex,price,sale_price,stock_on_hand,low_stock_threshold,is_active,position)
        values (pid,upper(trim(v->>'sku')),coalesce(v->>'size',''),coalesce(v->>'color',''),nullif(v->>'color_hex',''),(v->>'price')::numeric,nullif(v->>'sale_price','')::numeric,st,coalesce(nullif(v->>'low_stock_threshold','')::int,5),coalesce((v->>'is_active')::boolean,true),idx)
        returning id into vid;
        if st>0 then insert into inventory_movements(variant_id,kind,on_hand_delta,reason,actor) values (vid,'initial',st,'Opening stock',auth.uid()); end if;
      else
        -- stock is deliberately not editable here; use stock adjustments so history stays complete.
        update product_variants set sku=upper(trim(v->>'sku')),size=coalesce(v->>'size',''),color=coalesce(v->>'color',''),color_hex=nullif(v->>'color_hex',''),price=(v->>'price')::numeric,sale_price=nullif(v->>'sale_price','')::numeric,
          low_stock_threshold=coalesce(nullif(v->>'low_stock_threshold','')::int,5),is_active=coalesce((v->>'is_active')::boolean,true),position=idx where id=vid and product_id=pid;
        if not found then perform app.fail('Variant not found'); end if;
      end if;
      keep := keep || vid;
    end loop;
    if exists (select 1 from product_variants where product_id=pid and not id=any(keep) and stock_reserved>0) then perform app.fail('A removed variant has stock reserved for open orders. Deactivate it instead.'); end if;
    delete from product_variants where product_id=pid and not id=any(keep);
  exception
    when unique_violation then perform app.fail('That slug, SKU, or size/colour combination is already in use');
    when check_violation then perform app.fail('Check prices: a sale price must be above zero and below the regular price');
    when not_null_violation then perform app.fail('Every variant needs a price');
  end;
  delete from product_media where product_id=pid;
  insert into product_media(product_id,url,alt,position) select pid,m->>'url',coalesce(m->>'alt',''),n from jsonb_array_elements(coalesce(p->'media','[]')) with ordinality x(m,n) where m->>'url' ~ '^(/|https://|http://(localhost|127\.0\.0\.1)(:[0-9]+)?/)';
  delete from collection_products where product_id=pid;
  insert into collection_products(collection_id,product_id) select value::int,pid from jsonb_array_elements_text(coalesce(p->'collection_ids','[]'));
  perform app.audit('product.save','product',pid::text,jsonb_build_object('name',r.name));
  return pid;
end $$;

create or replace function public.admin_products_bulk(p_ids uuid[], p_action text) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  perform app.require_perm('products.manage');
  if p_action in ('active','draft','archived') then update products set status=p_action, updated_at=now() where id=any(p_ids);
  elsif p_action in ('feature','unfeature') then update products set is_featured=(p_action='feature'), updated_at=now() where id=any(p_ids);
  elsif p_action='delete' then
    if exists (select 1 from order_items where product_id=any(p_ids)) then perform app.fail('Products with order history cannot be deleted. Archive them instead.'); end if;
    delete from products where id=any(p_ids);
  else perform app.fail('Unknown action'); end if;
  get diagnostics n = row_count;
  perform app.audit('product.'||p_action,'product',array_to_string(p_ids,','));
  return n;
end $$;

create or replace function public.admin_adjust_stock(p_variant uuid, p_delta int, p_reason text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v product_variants;
begin
  perform app.require_perm('inventory.manage');
  if p_delta is null or p_delta=0 or abs(p_delta)>100000 then perform app.fail('Enter a non-zero quantity'); end if;
  if length(trim(coalesce(p_reason,'')))<3 then perform app.fail('Record why stock is changing'); end if;
  select * into v from product_variants where id=p_variant for update;
  if v.id is null then perform app.fail('Variant not found'); end if;
  if v.stock_on_hand+p_delta < v.stock_reserved then perform app.fail(format('Cannot go below the %s units reserved for orders',v.stock_reserved)); end if;
  update product_variants set stock_on_hand=stock_on_hand+p_delta where id=v.id;
  insert into inventory_movements(variant_id,kind,on_hand_delta,reason,actor) values (v.id,'adjustment',p_delta,trim(p_reason),auth.uid());
  perform app.audit('inventory.adjust','variant',v.sku,jsonb_build_object('delta',p_delta,'reason',p_reason));
end $$;

create or replace function app.low_stock_alert() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare a int := new.stock_on_hand-new.stock_reserved; b int := old.stock_on_hand-old.stock_reserved;
begin
  if (a<=0 and b>0) or (a<=new.low_stock_threshold and b>new.low_stock_threshold) then
    perform app.notify('stock', case when a<=0 then 'Out of stock · ' else 'Low stock · ' end||new.sku, a||' available', '/admin/inventory?status='||case when a<=0 then 'out' else 'low' end, 'inventory.manage');
  end if; return new;
end $$;
create trigger low_stock after update of stock_on_hand, stock_reserved on public.product_variants for each row execute function app.low_stock_alert();

create or replace function app.category_no_cycle() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.parent_id is not null and exists (with recursive up as (select id,parent_id from categories where id=new.parent_id union select c.id,c.parent_id from categories c join up on c.id=up.parent_id) select 1 from up where id=new.id)
  then perform app.fail('A category cannot sit inside itself'); end if; return new;
end $$;
create trigger category_cycle before insert or update of parent_id on public.categories for each row execute function app.category_no_cycle();

-- ───────── Whitelisted content/configuration resources ─────────
create table app.resources (name text primary key, tbl text not null, perm text not null, cols text[] not null, search text not null, sort text not null, pk text not null default 'id', can_create boolean not null default true, can_delete boolean not null default true);
insert into app.resources values
 ('categories','categories','products.manage','{name,slug,parent_id,description,image_url,position,is_visible,is_featured}','name','position, name','id',true,true),
 ('brands','brands','products.manage','{name,slug,logo_url,is_visible}','name','name','id',true,true),
 ('collections','collections','content.manage','{name,slug,description,image_url,position,is_featured,is_visible}','name','position, name','id',true,true),
 ('campaigns','campaigns','marketing.manage','{name,percent_off,category_id,collection_id,starts_at,ends_at,is_active}','name','id desc','id',true,true),
 ('coupons','coupons','marketing.manage','{code,kind,value,min_subtotal,max_discount,starts_at,ends_at,usage_limit,per_phone_limit,is_active}','code','id desc','id',true,true),
 ('banners','banners','content.manage','{placement,eyebrow,title,body,image_url,badge,cta_label,cta_href,position,is_active,starts_at,ends_at}','title','placement, position, id','id',true,true),
 ('home_sections','home_sections','content.manage','{kind,eyebrow,title,body,position,is_active}','title','position, id','id',true,true),
 ('pages','pages','content.manage','{slug,title,body,seo_description,is_published}','title','title','id',true,true),
 ('nav_links','nav_links','content.manage','{location,group_label,label,href,position,is_active}','label','location, position, id','id',true,true),
 ('shipping_zones','shipping_zones','shipping.manage','{name}','name','id','id',true,true),
 ('shipping_methods','shipping_methods','shipping.manage','{zone_id,name,charge,free_over,eta_min_days,eta_max_days,cod_allowed,courier,is_active,position}','name','zone_id, position','id',true,true),
 ('divisions','divisions','shipping.manage','{name,is_active}','name','name','id',true,false),
 ('districts','districts','shipping.manage','{division_id,name,zone_id,is_active}','name','name','id',true,false),
 ('upazilas','upazilas','shipping.manage','{district_id,name,kind,zone_id,is_active}','name','district_id, name','id',true,false),
 ('payment_methods','payment_methods','payments.manage','{name,account_number,instructions,is_active,position}','name','position','code',false,false),
 ('reviews','reviews','content.manage','{status}','author','(status=''pending'') desc, id desc','id',false,true),
 ('support','support_messages','support.manage','{status,internal_note,reply}','subject','(status=''new'') desc, id desc','id',false,true),
 ('subscribers','newsletter_subscribers','marketing.manage','{status}','email','id desc','id',false,true),
 ('settings','settings','settings.manage','{value}','label','group_name, key','key',false,false);

create or replace function app.resource(p text) returns app.resources language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r app.resources;
begin select * into r from app.resources where name=p; if r.name is null then perform app.fail('Unknown resource'); end if; perform app.require_perm(r.perm); return r; end $$;

create or replace function public.admin_list(p_resource text, p_q text default '', p_page int default 1) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r app.resources := app.resource(p_resource); res jsonb; per int := 25; pg int := greatest(coalesce(p_page,1),1);
begin
  execute format('select jsonb_build_object(''total'',(select count(*) from public.%1$I where %2$I ilike $1),''page'',$2,''per'',$3,''items'',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from public.%1$I where %2$I ilike $1 order by %3$s limit $3 offset ($2-1)*$3) x),''[]''))', r.tbl, r.search, r.sort)
  into res using app.like(p_q), pg, per;
  return res;
end $$;

create or replace function public.admin_get(p_resource text, p_id text) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r app.resources := app.resource(p_resource); res jsonb;
begin execute format('select to_jsonb(x) from public.%I x where %I::text=$1', r.tbl, r.pk) into res using p_id; return res; end $$;

create or replace function public.admin_options() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not app.is_staff() then raise exception 'Staff only' using errcode='42501'; end if;
  return jsonb_build_object(
    'category_id',coalesce((select jsonb_agg(jsonb_build_array(id,name) order by name) from categories),'[]'),
    'collection_id',coalesce((select jsonb_agg(jsonb_build_array(id,name) order by name) from collections),'[]'),
    'zone_id',coalesce((select jsonb_agg(jsonb_build_array(id,name) order by name) from shipping_zones),'[]'),
    'division_id',coalesce((select jsonb_agg(jsonb_build_array(id,name) order by name) from divisions),'[]'),
    'district_id',coalesce((select jsonb_agg(jsonb_build_array(id,name) order by name) from districts),'[]'));
end $$;

create or replace function public.admin_save(p_resource text, p_id text, p_data jsonb) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare r app.resources := app.resource(p_resource); cols text; res text; clean jsonb;
begin
  select coalesce(jsonb_object_agg(key,value),'{}') into clean from jsonb_each(p_data) where key=any(r.cols);
  select string_agg(quote_ident(key), ',') into cols from jsonb_object_keys(clean) key;
  if cols is null then perform app.fail('Nothing to save'); end if;
  begin
    if nullif(p_id,'') is null then
      if not r.can_create then perform app.fail('New records cannot be created here'); end if;
      execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I,$1) returning %3$I::text', r.tbl, cols, r.pk) into res using clean;
    else
      execute format('update public.%1$I t set (%2$s) = row(%4$s) from jsonb_populate_record(null::public.%1$I,$1) s where t.%3$I::text=$2 returning t.%3$I::text', r.tbl, cols, r.pk,
        (select string_agg('s.'||quote_ident(key), ',') from jsonb_object_keys(clean) key)) into res using clean, p_id;
      if res is null then perform app.fail('Record not found'); end if;
    end if;
  exception
    when unique_violation then perform app.fail('That value is already in use');
    when check_violation then perform app.fail('One of the values is not allowed. Check formats and ranges.');
    when not_null_violation then perform app.fail('A required field is empty');
    when foreign_key_violation then perform app.fail('A linked record does not exist');
    when invalid_text_representation or datetime_field_overflow or invalid_datetime_format then perform app.fail('A field has an invalid format');
  end;
  perform app.audit(p_resource||case when nullif(p_id,'') is null then '.create' else '.update' end, p_resource, res, clean - 'body');
  return res;
end $$;

create or replace function public.admin_delete(p_resource text, p_id text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r app.resources := app.resource(p_resource);
begin
  if not r.can_delete then perform app.fail('These records cannot be deleted. Deactivate them instead.'); end if;
  begin execute format('delete from public.%I where %I::text=$1', r.tbl, r.pk) using p_id;
  exception when foreign_key_violation then perform app.fail('This record is still in use. Move or remove what depends on it first.'); end;
  perform app.audit(p_resource||'.delete', p_resource, p_id);
end $$;

create or replace function public.admin_notifications_read(p_id bigint default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform app.require_perm('dashboard.view'); update notifications set is_read=true where (p_id is null or id=p_id) and app.has_perm(permission); end $$;

-- ───────── Staff, roles, reports ─────────
create or replace function public.admin_team() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('staff.manage');
  return jsonb_build_object(
    'staff',coalesce((select jsonb_agg(to_jsonb(s) order by created_at) from staff s),'[]'),
    'roles',(select jsonb_agg(to_jsonb(r) || jsonb_build_object('permissions',coalesce((select jsonb_agg(permission) from role_permissions where role_key=r.key),'[]')) order by r.key) from admin_roles r));
end $$;

create or replace function public.admin_staff_save(p_email text, p_role text, p_name text default '', p_active boolean default true) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid; em text := lower(trim(p_email));
begin
  perform app.require_perm('staff.manage');
  select id into u from auth.users where lower(email)=em;
  if u is null then perform app.fail('No account uses that email. Ask them to register first.'); end if;
  if not exists (select 1 from admin_roles where key=p_role) then perform app.fail('Unknown role'); end if;
  if u=auth.uid() then perform app.fail('You cannot change your own role'); end if;
  -- Only a Super Admin may grant or alter Super Admin.
  if (p_role='super_admin' or exists (select 1 from staff where user_id=u and role_key='super_admin'))
     and not exists (select 1 from staff where user_id=auth.uid() and role_key='super_admin' and is_active) then perform app.fail('Only a Super Admin can do that'); end if;
  insert into staff(user_id,email,display_name,role_key,is_active) values (u,em,coalesce(p_name,''),p_role,p_active)
  on conflict (user_id) do update set role_key=excluded.role_key, is_active=excluded.is_active, display_name=coalesce(nullif(excluded.display_name,''),staff.display_name);
  perform app.audit('staff.save','staff',em,jsonb_build_object('role',p_role,'active',p_active));
end $$;

create or replace function public.admin_role_save(p_key text, p_name text, p_permissions text[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('staff.manage');
  if not exists (select 1 from staff where user_id=auth.uid() and role_key='super_admin' and is_active) then perform app.fail('Only a Super Admin can edit roles'); end if;
  if p_key='super_admin' then perform app.fail('The Super Admin role is fixed'); end if;
  if p_key !~ '^[a-z_]{3,30}$' then perform app.fail('Role key may use lowercase letters and underscores'); end if;
  insert into admin_roles(key,name) values (p_key,p_name) on conflict (key) do update set name=excluded.name;
  delete from role_permissions where role_key=p_key;
  insert into role_permissions select p_key, x from unnest(p_permissions) x where x in (select permission from role_permissions where role_key='super_admin');
  perform app.audit('role.save','role',p_key,jsonb_build_object('permissions',p_permissions));
end $$;

create or replace function public.admin_report(p_kind text, p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare base text; r jsonb;
begin
  perform app.require_perm('reports.view');
  base := case p_kind
   when 'sales' then $q$select app.day(created_at) as date, count(*) as orders, sum(subtotal) as subtotal, sum(discount) as discount, sum(shipping_fee) as shipping, sum(total) as total from orders where app.day(created_at) between $1 and $2 and status not in ('cancelled','returned') group by 1 order by 1$q$
   when 'revenue' then $q$select app.day(coalesce(reviewed_at,created_at)) as date, method, count(*) as payments, sum(amount) as received from payments where status='paid' and app.day(coalesce(reviewed_at,created_at)) between $1 and $2 group by 1,2 order by 1,2$q$
   when 'products' then $q$select i.product_name as product, i.sku, sum(i.quantity) as units, sum(i.line_total) as sales from order_items i join orders o on o.id=i.order_id where app.day(o.created_at) between $1 and $2 and o.status not in ('cancelled','returned') group by 1,2 order by 3 desc$q$
   when 'inventory' then $q$select p.name as product, v.sku, v.stock_on_hand as on_hand, v.stock_reserved as reserved, v.stock_on_hand-v.stock_reserved as available, v.price, v.stock_on_hand*v.price as retail_value from product_variants v join products p on p.id=v.product_id where $1::date<=$2::date order by 1,2$q$
   when 'customers' then $q$select c.full_name as customer, c.phone, count(o.id) as orders, coalesce(sum(o.total),0) as order_value from customers c join orders o on o.customer_id=c.id where app.day(o.created_at) between $1 and $2 and o.status not in ('cancelled','returned') group by c.id order by 4 desc$q$
   when 'payments' then $q$select o.order_number, x.method, x.amount, x.status, x.trx_ref, x.created_at from payments x join orders o on o.id=x.order_id where app.day(x.created_at) between $1 and $2 order by x.created_at$q$
   when 'orders' then $q$select order_number, created_at, customer_name, district_name as district, total, status, payment_method, payment_status from orders where app.day(created_at) between $1 and $2 order by created_at$q$
   when 'coupons' then $q$select c.code, count(r.order_id) as uses, coalesce(sum(r.discount),0) as discount_given, coalesce(sum(o.total),0) as order_value from coupons c left join coupon_redemptions r on r.coupon_id=c.id and not r.released and app.day(r.created_at) between $1 and $2 left join orders o on o.id=r.order_id group by c.code order by 2 desc$q$
   end;
  if base is null then perform app.fail('Unknown report'); end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x)),''[]'') from (select * from (%s) y limit 5000) x', base) into r using p_from, p_to;
  return r;
end $$;

-- Run once from the Supabase SQL editor after registering your account.
create or replace function app.bootstrap_super_admin(p_email text) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid;
begin
  if exists (select 1 from staff where role_key='super_admin' and is_active) then perform app.fail('A Super Admin already exists'); end if;
  select id into u from auth.users where lower(email)=lower(trim(p_email));
  if u is null then perform app.fail('Register that email on the site first'); end if;
  insert into staff(user_id,email,role_key) values (u,lower(trim(p_email)),'super_admin')
  on conflict (user_id) do update set role_key='super_admin', is_active=true;
  return 'Super Admin created';
end $$;

-- Customer header bell: live offers plus the signed-in customer's order updates.
create or replace function public.customer_feed() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'offers',coalesce((select jsonb_agg(jsonb_build_object('title',name,'body',trim(to_char(percent_off,'FM990'))||'% off','href','/shop?sale=1')) from campaigns where is_active and starts_at<=now() and (ends_at is null or ends_at>now())),'[]'),
    'updates',coalesce((select jsonb_agg(x) from (select o.order_number, e.message, e.created_at from order_events e join orders o on o.id=e.order_id where o.user_id=auth.uid() and e.is_public order by e.created_at desc limit 20) x),'[]')) $$;
