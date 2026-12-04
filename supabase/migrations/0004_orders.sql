-- CUTRUS 0004: atomic ordering, payments, order lifecycle, returns and refunds.
create or replace function public.place_order(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid(); key uuid; hash text; o orders; c carts; line record; v product_variants;
  ph text := app.norm_phone(p->>'phone'); nm text := trim(coalesce(p->>'name','')); em text := nullif(lower(trim(coalesce(p->>'email',''))),'');
  addr text := trim(coalesce(p->>'address','')); up record; m shipping_methods; pm payment_methods;
  sub numeric := 0; fee numeric; disc numeric := 0; cid int; cust uuid; n int := 0; items jsonb := '[]'; price numeric;
begin
  begin key := (p->>'idempotency_key')::uuid; exception when others then key := null; end;
  if key is null then perform app.fail('Please reload checkout and try again'); end if;
  hash := md5((p - 'idempotency_key' - 'cart_token')::text);
  -- Serialise retries of the same submission, then return the original order.
  perform pg_advisory_xact_lock(hashtextextended(key::text, 0));
  select * into o from orders where idempotency_key = key;
  if o.id is not null then
    if o.request_hash <> hash then perform app.fail('This order was already submitted. Please review your orders.'); end if;
    return jsonb_build_object('order_number', o.order_number, 'access_token', o.access_token, 'duplicate', true);
  end if;
  if length(nm) < 2 or length(nm) > 100 then perform app.fail('Please enter your full name'); end if;
  if ph is null then perform app.fail('Enter a valid Bangladeshi mobile number (01XXXXXXXXX)'); end if;
  if em is not null and (length(em) > 160 or em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then perform app.fail('Enter a valid email address'); end if;
  if length(addr) < 8 or length(addr) > 400 then perform app.fail('Please enter your detailed address'); end if;
  select u.id, u.name as upazila, d.name as district, v2.name as division into up
    from upazilas u join districts d on d.id=u.district_id join divisions v2 on v2.id=d.division_id
    where u.id = nullif(p->>'upazila_id','')::int and u.is_active and d.is_active and v2.is_active;
  if up.id is null then perform app.fail('Please select your division, district and upazila'); end if;
  select * into m from shipping_methods where id = nullif(p->>'shipping_method_id','')::int and is_active and zone_id = app.zone_for(up.id);
  if m.id is null then perform app.fail('Please choose a delivery method'); end if;
  select * into pm from payment_methods where code = p->>'payment_method' and is_active;
  if pm.code is null then perform app.fail('Please choose a payment method'); end if;
  if pm.kind = 'cod' and not m.cod_allowed then perform app.fail('Cash on delivery is not available for this delivery method'); end if;
  perform app.rate_limit('order:'||ph, 8, interval '1 hour');

  c := app.cart_resolve(nullif(p->>'cart_token','')::uuid, false);
  if c.id is null then perform app.fail('Your bag is empty'); end if;
  perform 1 from carts where id = c.id for update;
  -- Lock variants in a stable order so concurrent checkouts cannot oversell or deadlock.
  for line in select variant_id, quantity from cart_items where cart_id = c.id order by variant_id loop
    select * into v from product_variants where id = line.variant_id for update;
    if not v.is_active or not exists (select 1 from products where id=v.product_id and status='active') then perform app.fail('An item in your bag is no longer available'); end if;
    if v.stock_on_hand - v.stock_reserved < line.quantity then
      perform app.fail(format('Not enough stock for %s (%s available)', (select name from products where id=v.product_id), v.stock_on_hand - v.stock_reserved)); end if;
    price := app.unit_price(v); sub := sub + price * line.quantity; n := n + 1;
    items := items || jsonb_build_object('product_id', v.product_id, 'variant_id', v.id, 'sku', v.sku, 'qty', line.quantity, 'price', price,
      'name', (select name from products where id=v.product_id), 'label', concat_ws(' / ', nullif(v.color,''), nullif(v.size,'')),
      'image', (select url from product_media where product_id=v.product_id order by position,id limit 1));
  end loop;
  if n = 0 then perform app.fail('Your bag is empty'); end if;
  fee := app.shipping_fee(m, sub);
  if nullif(trim(coalesce(p->>'coupon','')),'') is not null then
    select d.coupon_id, d.discount into cid, disc from app.coupon_discount(p->>'coupon', sub, fee, ph, true) d;
  end if;
  -- The customer saw a total; never silently charge a different one.
  if nullif(p->>'expected_total','') is not null and (p->>'expected_total')::numeric <> sub - disc + fee then
    perform app.fail('Prices changed while you were checking out. Please review the new total.'); end if;

  if uid is not null then
    select id into cust from customers where user_id = uid;
    if cust is null then insert into customers(user_id,full_name,phone,email) values (uid,nm,ph,em) returning id into cust; end if;
  else
    insert into customers(full_name,phone,email) values (nm,ph,em)
    on conflict (phone) where user_id is null do update set updated_at = now() returning id into cust;
  end if;

  insert into orders(order_number, idempotency_key, request_hash, customer_id, user_id, customer_name, phone, email, upazila_id,
    division_name, district_name, upazila_name, address_line, postcode, customer_note, shipping_method_id, shipping_method_name,
    subtotal, discount, shipping_fee, total, coupon_code, payment_method)
  values ('CT-' || to_char(now() at time zone 'Asia/Dhaka','YYMMDD') || '-' || nextval('order_number_seq'), key, hash, cust, uid, nm, ph, em, up.id,
    up.division, up.district, up.upazila, addr, nullif(left(trim(coalesce(p->>'postcode','')),10),''), left(coalesce(p->>'note',''),500), m.id, m.name,
    sub, disc, fee, sub - disc + fee, case when cid is not null then upper(trim(p->>'coupon')) end, pm.code)
  returning * into o;

  insert into order_items(order_id,product_id,variant_id,product_name,variant_label,sku,image_url,unit_price,quantity,line_total)
  select o.id, (i->>'product_id')::uuid, (i->>'variant_id')::uuid, i->>'name', i->>'label', i->>'sku', i->>'image',
         (i->>'price')::numeric, (i->>'qty')::int, (i->>'price')::numeric*(i->>'qty')::int from jsonb_array_elements(items) i;
  update product_variants x set stock_reserved = x.stock_reserved + i.quantity from order_items i where i.order_id=o.id and x.id=i.variant_id;
  insert into inventory_movements(variant_id,kind,reserved_delta,reason,order_id,actor)
    select variant_id,'reserve',quantity,'Order '||o.order_number,o.id,uid from order_items where order_id=o.id;
  if cid is not null then
    insert into coupon_redemptions(coupon_id,order_id,phone,discount) values (cid,o.id,ph,disc);
    update coupons set used_count = used_count + 1 where id = cid;
  end if;
  delete from cart_items where cart_id = c.id;
  insert into order_events(order_id,message,is_public,actor) values (o.id,'Order placed',true,uid);
  perform app.notify('order','New order '||o.order_number, nm||' · ৳'||trunc(o.total), '/admin/orders/'||o.id, 'orders.manage');
  return jsonb_build_object('order_number', o.order_number, 'access_token', o.access_token, 'duplicate', false);
end $$;

create or replace function app.order_json(o public.orders, p_staff boolean) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select (case when p_staff then to_jsonb(o) - 'access_token' - 'request_hash' - 'idempotency_key'
          else to_jsonb(o) - 'request_hash' - 'idempotency_key' - 'customer_id' - 'user_id' end)
  || jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by id) from order_items i where order_id=o.id),'[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('message',message,'is_public',is_public,'created_at',created_at) order by created_at,id) from order_events where order_id=o.id and (p_staff or is_public)),'[]'),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id',id,'method',method,'amount',amount,'status',status,'trx_ref',trx_ref,'sender_number',sender_number,'review_note',review_note,'created_at',created_at) order by created_at) from payments where order_id=o.id),'[]'),
    'refunds', coalesce((select jsonb_agg(jsonb_build_object('amount',amount,'method',method,'reference',reference,'created_at',created_at) order by id) from refunds where order_id=o.id),'[]'),
    'requests', coalesce((select jsonb_agg(to_jsonb(r) order by id) from order_requests r where order_id=o.id),'[]'),
    'method', (select jsonb_build_object('name',name,'kind',kind,'account_number',account_number,'instructions',instructions) from payment_methods where code=o.payment_method)) $$;

-- Resolves an order the caller may act on: holder of the access token, or the signed-in owner.
create or replace function app.my_order(p_ref text, p_lock boolean default false) returns public.orders
language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders;
begin
  select * into o from orders where access_token::text = p_ref or (order_number = p_ref and user_id = auth.uid());
  if o.id is null then perform app.fail('Order not found'); end if;
  if p_lock then select * into o from orders where id=o.id for update; end if;
  return o;
end $$;

create or replace function public.order_view(p_ref text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as
$$ begin return app.order_json(app.my_order(p_ref), false); end $$;

-- Guest tracking needs both the order number and the phone used. Same message for either mismatch.
create or replace function public.order_track(p_number text, p_phone text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; num text := upper(trim(left(coalesce(p_number,''),40)));
begin
  perform app.rate_limit('track:'||num, 10, interval '15 minutes');
  perform app.rate_limit('trackp:'||coalesce(app.norm_phone(p_phone),'invalid'), 20, interval '15 minutes');
  select * into o from orders where order_number = num and phone = app.norm_phone(p_phone);
  if o.id is null then return null; end if;
  return app.order_json(o, false);
end $$;

create or replace function public.my_orders() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('order_number',order_number,'total',total,'status',status,'payment_status',payment_status,'created_at',created_at,
    'items',(select count(*) from order_items i where i.order_id=o.id)) order by created_at desc),'[]') from orders o where user_id = auth.uid() $$;

-- Customer submits proof of a manual payment. This NEVER marks anything paid.
create or replace function public.payment_submit(p_ref text, p_trx text, p_sender text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; pm payment_methods; pid uuid; trx text := upper(trim(coalesce(p_trx,'')));
begin
  o := app.my_order(p_ref, true);
  select * into pm from payment_methods where code=o.payment_method;
  if pm.kind <> 'manual' then perform app.fail('This order does not use a manual payment method'); end if;
  if o.status in ('cancelled','returned') then perform app.fail('This order is closed'); end if;
  if o.payment_status not in ('unpaid','rejected') then perform app.fail('A payment is already recorded for this order'); end if;
  if trx !~ '^[A-Z0-9-]{5,40}$' then perform app.fail('Enter the transaction ID exactly as shown in your receipt'); end if;
  if length(trim(coalesce(p_sender,''))) < 4 or length(p_sender) > 60 then perform app.fail('Enter the sender number or account'); end if;
  perform app.rate_limit('pay:'||o.id, 6, interval '1 hour');
  begin
    insert into payments(order_id,method,amount,status,trx_ref,sender_number) values (o.id,o.payment_method,o.total,'submitted',trx,trim(p_sender)) returning id into pid;
  exception when unique_violation then perform app.fail('This transaction ID has already been submitted'); end;
  insert into payment_events(payment_id,status,note,actor) values (pid,'submitted','Submitted by customer',auth.uid());
  update orders set payment_status='submitted', updated_at=now() where id=o.id;
  insert into order_events(order_id,message,is_public,actor) values (o.id,'Payment information submitted, awaiting verification',true,auth.uid());
  perform app.notify('payment','Payment to verify · '||o.order_number, pm.name||' '||trx, '/admin/payments', 'payments.manage');
end $$;

create or replace function public.admin_payment_review(p_payment uuid, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare pay payments; o orders;
begin
  perform app.require_perm('payments.manage');
  select * into pay from payments where id=p_payment;
  if pay.id is null then perform app.fail('Payment not found'); end if;
  select * into o from orders where id=pay.order_id for update;
  select * into pay from payments where id=p_payment for update;
  if pay.status <> 'submitted' then perform app.fail('This payment has already been reviewed'); end if;
  if p_approve and o.status in ('cancelled','returned') then perform app.fail('Order is closed; reject this payment and refund outside the system if money arrived'); end if;
  if not p_approve and length(trim(coalesce(p_note,''))) < 3 then perform app.fail('Give a reason for rejecting'); end if;
  update payments set status=case when p_approve then 'paid' else 'rejected' end, reviewed_by=auth.uid(), reviewed_at=now(), review_note=coalesce(p_note,'') where id=pay.id;
  update orders set payment_status=case when p_approve then 'paid' else 'rejected' end, updated_at=now() where id=o.id;
  insert into payment_events(payment_id,status,note,actor) values (pay.id, case when p_approve then 'paid' else 'rejected' end, coalesce(p_note,''), auth.uid());
  insert into order_events(order_id,message,is_public,actor) values (o.id, case when p_approve then 'Payment verified' else 'Payment could not be verified: '||p_note end, true, auth.uid());
  perform app.audit(case when p_approve then 'payment.verify' else 'payment.reject' end,'payment',pay.id::text, jsonb_build_object('order',o.order_number,'amount',pay.amount));
end $$;

-- Cash on delivery: staff record the money actually collected.
create or replace function public.admin_record_cod(p_order uuid, p_reference text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; pid uuid;
begin
  perform app.require_perm('payments.manage');
  select * into o from orders where id=p_order for update;
  if o.id is null or (select kind from payment_methods where code=o.payment_method) <> 'cod' then perform app.fail('Not a cash on delivery order'); end if;
  if o.status <> 'delivered' then perform app.fail('Cash can be recorded after the order is delivered'); end if;
  if o.payment_status <> 'unpaid' then perform app.fail('Payment already recorded'); end if;
  insert into payments(order_id,method,amount,status,trx_ref,reviewed_by,reviewed_at) values (o.id,o.payment_method,o.total,'paid',nullif(upper(trim(p_reference)),''),auth.uid(),now()) returning id into pid;
  insert into payment_events(payment_id,status,note,actor) values (pid,'paid','Cash collected',auth.uid());
  update orders set payment_status='paid', updated_at=now() where id=o.id;
  insert into order_events(order_id,message,is_public,actor) values (o.id,'Cash payment received',true,auth.uid());
  perform app.audit('payment.cod','order',o.order_number);
end $$;

-- Online gateway: only callable by the server with the service role, after it has validated with the provider.
create or replace function public.gateway_confirm(p_order_number text, p_method text, p_provider_ref text, p_amount numeric, p_currency text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; pid uuid;
begin
  select * into o from orders where order_number=p_order_number for update;
  if o.id is null or o.payment_method <> p_method or (select kind from payment_methods where code=p_method) <> 'gateway' then perform app.fail('Unknown gateway order'); end if;
  if exists (select 1 from payments where method=p_method and provider_ref=p_provider_ref) then return 'duplicate'; end if;
  if p_currency <> 'BDT' or p_amount <> o.total then perform app.fail('Amount mismatch'); end if;
  if o.payment_status = 'paid' or o.status in ('cancelled','returned') then
    perform app.notify('payment','Gateway payment needs manual review · '||o.order_number, p_provider_ref, '/admin/orders/'||o.id, 'payments.manage'); return 'review'; end if;
  insert into payments(order_id,method,amount,status,provider_ref) values (o.id,p_method,p_amount,'paid',p_provider_ref) returning id into pid;
  insert into payment_events(payment_id,status,note) values (pid,'paid','Validated with gateway');
  update orders set payment_status='paid', updated_at=now() where id=o.id;
  insert into order_events(order_id,message,is_public) values (o.id,'Online payment confirmed',true);
  return 'paid';
end $$;

-- ───────── Lifecycle ─────────
create or replace function app.transition_ok(a text, b text) returns boolean language sql immutable as $$
  select (a,b) in (('pending','confirmed'),('pending','cancelled'),('confirmed','processing'),('confirmed','cancelled'),
    ('processing','shipped'),('processing','cancelled'),('shipped','delivered'),('shipped','returned'),('delivered','returned')) $$;

create or replace function app.set_order_status(p_order uuid, p_new text, p_note text, p_restock boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; kind text;
begin
  select * into o from orders where id=p_order for update;
  if o.id is null then perform app.fail('Order not found'); end if;
  if not app.transition_ok(o.status, p_new) then perform app.fail(format('An order cannot move from %s to %s', o.status, p_new)); end if;
  select m.kind into kind from payment_methods m where m.code=o.payment_method;
  if p_new in ('processing','shipped') and kind <> 'cod' and o.payment_status <> 'paid' then perform app.fail('Verify payment before fulfilling this order'); end if;
  perform 1 from product_variants where id in (select variant_id from order_items where order_id=o.id) order by id for update;
  if p_new = 'cancelled' then
    update product_variants v set stock_reserved = v.stock_reserved - i.quantity from order_items i where i.order_id=o.id and v.id=i.variant_id;
    insert into inventory_movements(variant_id,kind,reserved_delta,reason,order_id,actor) select variant_id,'release',-quantity,'Cancelled '||o.order_number,o.id,auth.uid() from order_items where order_id=o.id and variant_id is not null;
    update coupons c set used_count = greatest(0, used_count-1) from coupon_redemptions r where r.order_id=o.id and r.coupon_id=c.id and not r.released;
    update coupon_redemptions set released=true where order_id=o.id;
    update payments set status='rejected', review_note='Order cancelled' where order_id=o.id and status in ('pending','submitted');
    if o.payment_status = 'submitted' then update orders set payment_status='rejected' where id=o.id; end if;
  elsif p_new = 'shipped' then
    update product_variants v set stock_reserved = v.stock_reserved - i.quantity, stock_on_hand = v.stock_on_hand - i.quantity from order_items i where i.order_id=o.id and v.id=i.variant_id;
    insert into inventory_movements(variant_id,kind,on_hand_delta,reserved_delta,reason,order_id,actor) select variant_id,'sale',-quantity,-quantity,'Shipped '||o.order_number,o.id,auth.uid() from order_items where order_id=o.id and variant_id is not null;
  elsif p_new = 'returned' and p_restock then
    update product_variants v set stock_on_hand = v.stock_on_hand + i.quantity from order_items i where i.order_id=o.id and v.id=i.variant_id;
    insert into inventory_movements(variant_id,kind,on_hand_delta,reason,order_id,actor) select variant_id,'restock',quantity,'Returned '||o.order_number,o.id,auth.uid() from order_items where order_id=o.id and variant_id is not null;
  end if;
  update orders set status=p_new, updated_at=now() where id=o.id;
  insert into order_events(order_id,message,is_public,actor) values (o.id,'Order '||p_new,true,auth.uid());
  if nullif(trim(coalesce(p_note,'')),'') is not null then insert into order_events(order_id,message,actor) values (o.id,trim(p_note),auth.uid()); end if;
end $$;

create or replace function public.admin_order_status(p_order uuid, p_status text, p_note text default '', p_restock boolean default true, p_courier text default null, p_tracking text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('orders.manage');
  if p_courier is not null or p_tracking is not null then
    update orders set courier=coalesce(p_courier,courier), tracking_code=coalesce(p_tracking,tracking_code) where id=p_order; end if;
  perform app.set_order_status(p_order,p_status,p_note,p_restock);
  perform app.audit('order.status','order',p_order::text,jsonb_build_object('status',p_status));
end $$;

create or replace function public.admin_order_note(p_order uuid, p_message text, p_public boolean default false) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_perm('orders.manage');
  if length(trim(coalesce(p_message,''))) < 2 then perform app.fail('Write a note first'); end if;
  insert into order_events(order_id,message,is_public,actor) values (p_order,left(trim(p_message),1000),p_public,auth.uid());
end $$;

create or replace function public.order_request(p_ref text, p_kind text, p_reason text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; days int;
begin
  o := app.my_order(p_ref, true);
  if length(trim(coalesce(p_reason,''))) < 5 or length(p_reason) > 800 then perform app.fail('Please describe the reason'); end if;
  if p_kind = 'cancel' then
    if o.status not in ('pending','confirmed','processing') then perform app.fail('This order can no longer be cancelled'); end if;
  elsif p_kind = 'return' then
    select coalesce(nullif(value,'')::int,7) into days from settings where key='return_window_days';
    if o.status <> 'delivered' then perform app.fail('Returns can be requested after delivery'); end if;
    if (select max(created_at) from order_events where order_id=o.id and message='Order delivered') < now() - make_interval(days=>coalesce(days,7)) then perform app.fail('The return window has closed'); end if;
  else perform app.fail('Unknown request'); end if;
  begin insert into order_requests(order_id,kind,reason) values (o.id,p_kind,trim(p_reason));
  exception when unique_violation then perform app.fail('A request is already open for this order'); end;
  insert into order_events(order_id,message,is_public,actor) values (o.id, initcap(p_kind)||' requested',true,auth.uid());
  perform app.notify('request',initcap(p_kind)||' request · '||o.order_number, left(p_reason,120), '/admin/orders/'||o.id, 'orders.manage');
end $$;

-- approve a cancel = cancel now; approve a return = await goods; complete a return = restock (optional) and mark returned.
create or replace function public.admin_request_resolve(p_request int, p_action text, p_resolution text default '', p_restock boolean default true)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r order_requests;
begin
  perform app.require_perm('orders.manage');
  select * into r from order_requests where id=p_request for update;
  if r.id is null then perform app.fail('Request not found'); end if;
  if p_action='reject' and r.status in ('open','approved') then update order_requests set status='rejected',resolution=p_resolution,resolved_at=now() where id=r.id;
  elsif p_action='approve' and r.status='open' and r.kind='cancel' then
    perform app.set_order_status(r.order_id,'cancelled',p_resolution,true); update order_requests set status='completed',resolution=p_resolution,resolved_at=now() where id=r.id;
  elsif p_action='approve' and r.status='open' then update order_requests set status='approved',resolution=p_resolution where id=r.id;
  elsif p_action='complete' and r.status='approved' and r.kind='return' then
    perform app.set_order_status(r.order_id,'returned',p_resolution,p_restock); update order_requests set status='completed',resolution=p_resolution,resolved_at=now() where id=r.id;
  else perform app.fail('That action is not available for this request'); end if;
  insert into order_events(order_id,message,is_public,actor) values (r.order_id,initcap(r.kind)||' request '||p_action||case p_action when 'reject' then 'ed' else 'd' end,true,auth.uid());
  perform app.audit('request.'||p_action,'order_request',r.id::text);
end $$;

-- Records a refund that staff have already sent. It does not move money.
create or replace function public.admin_refund(p_order uuid, p_amount numeric, p_method text, p_reference text, p_reason text default '')
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare o orders; paid numeric; done numeric;
begin
  perform app.require_perm('payments.manage');
  select * into o from orders where id=p_order for update;
  select coalesce(sum(amount),0) into paid from payments where order_id=p_order and status='paid';
  select coalesce(sum(amount),0) into done from refunds where order_id=p_order;
  if p_amount is null or p_amount <= 0 or p_amount > paid - done then perform app.fail(format('Refund must be between 1 and ৳%s', trunc(paid-done))); end if;
  if length(trim(coalesce(p_reference,''))) < 3 then perform app.fail('Enter the refund transaction reference'); end if;
  begin insert into refunds(order_id,amount,method,reference,reason,created_by) values (p_order,p_amount,p_method,trim(p_reference),p_reason,auth.uid());
  exception when unique_violation then perform app.fail('This refund reference is already recorded'); end;
  update orders set payment_status=case when done+p_amount >= paid then 'refunded' else 'partially_refunded' end, updated_at=now() where id=p_order;
  insert into order_events(order_id,message,is_public,actor) values (p_order,'Refund of ৳'||p_amount||' recorded',true,auth.uid());
  perform app.audit('payment.refund','order',o.order_number,jsonb_build_object('amount',p_amount));
end $$;
