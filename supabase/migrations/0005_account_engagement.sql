-- CUTRUS 0005: accounts, wishlist, reviews, contact and newsletter.
create or replace function app.require_user() returns uuid language plpgsql stable as
$$ begin if auth.uid() is null then raise exception 'Please sign in' using errcode='42501'; end if; return auth.uid(); end $$;

create or replace function app.my_customer() returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := app.require_user(); c uuid;
begin
  insert into customers(user_id,email,full_name) select uid, u.email, coalesce(u.raw_user_meta_data->>'full_name','') from auth.users u where u.id=uid
  on conflict (user_id) do nothing;
  select id into c from customers where user_id=uid; return c;
end $$;

create or replace function public.account_get() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare c uuid := app.my_customer();
begin
  return jsonb_build_object(
    'profile', (select jsonb_build_object('full_name',full_name,'phone',phone,'email',email) from customers where id=c),
    'addresses', coalesce((select jsonb_agg(to_jsonb(a) || jsonb_build_object('upazila',u.name,'district',d.name,'division',v.name) order by a.is_default desc,a.created_at)
       from customer_addresses a join upazilas u on u.id=a.upazila_id join districts d on d.id=u.district_id join divisions v on v.id=d.division_id where a.customer_id=c),'[]'),
    'wishlist', coalesce((select jsonb_agg(to_jsonb(k) order by w.created_at desc) from wishlist_items w join app.product_cards k on k.id=w.product_id where w.user_id=auth.uid()),'[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('product',p.name,'slug',p.slug,'rating',r.rating,'title',r.title,'status',r.status) order by r.created_at desc) from reviews r join products p on p.id=r.product_id where r.user_id=auth.uid()),'[]'),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('order_number',o.order_number,'kind',q.kind,'status',q.status,'reason',q.reason,'resolution',q.resolution,'created_at',q.created_at) order by q.id desc) from order_requests q join orders o on o.id=q.order_id where o.user_id=auth.uid()),'[]'));
end $$;

create or replace function public.profile_save(p_name text, p_phone text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c uuid := app.my_customer();
begin
  if length(trim(coalesce(p_name,''))) < 2 then perform app.fail('Enter your name'); end if;
  if nullif(trim(p_phone),'') is not null and app.norm_phone(p_phone) is null then perform app.fail('Enter a valid mobile number'); end if;
  update customers set full_name=left(trim(p_name),100), phone=app.norm_phone(p_phone), updated_at=now() where id=c;
end $$;

create or replace function public.address_save(p jsonb) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c uuid := app.my_customer(); aid uuid := nullif(p->>'id','')::uuid;
begin
  if app.norm_phone(p->>'phone') is null then perform app.fail('Enter a valid mobile number'); end if;
  if length(trim(coalesce(p->>'recipient',''))) < 2 or length(trim(coalesce(p->>'address_line',''))) < 8 then perform app.fail('Complete the recipient and address'); end if;
  if app.zone_for(nullif(p->>'upazila_id','')::int) is null then perform app.fail('Select an upazila'); end if;
  if (p->>'is_default')::boolean then update customer_addresses set is_default=false where customer_id=c; end if;
  if aid is null then
    if (select count(*) from customer_addresses where customer_id=c) >= 10 then perform app.fail('Address book is full'); end if;
    insert into customer_addresses(customer_id,label,recipient,phone,upazila_id,address_line,postcode,is_default)
    values (c,coalesce(nullif(p->>'label',''),'Home'),trim(p->>'recipient'),app.norm_phone(p->>'phone'),(p->>'upazila_id')::int,trim(p->>'address_line'),nullif(p->>'postcode',''),coalesce((p->>'is_default')::boolean,false));
  else
    update customer_addresses set label=coalesce(nullif(p->>'label',''),label),recipient=trim(p->>'recipient'),phone=app.norm_phone(p->>'phone'),upazila_id=(p->>'upazila_id')::int,address_line=trim(p->>'address_line'),postcode=nullif(p->>'postcode',''),is_default=coalesce((p->>'is_default')::boolean,false)
    where id=aid and customer_id=c;
  end if;
end $$;

create or replace function public.address_delete(p_id uuid) returns void language plpgsql security definer set search_path = public, pg_temp as
$$ declare c uuid := app.my_customer(); begin delete from customer_addresses where id=p_id and customer_id=c; end $$;

create or replace function public.wishlist_toggle(p_product uuid) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := app.require_user();
begin
  delete from wishlist_items where user_id=uid and product_id=p_product;
  if found then return false; end if;
  insert into wishlist_items(user_id,product_id) select uid,id from products where id=p_product and status='active';
  return found;
end $$;

create or replace function public.review_submit(p_product uuid, p_rating int, p_title text, p_body text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := app.require_user(); c uuid := app.my_customer();
begin
  if p_rating is null or p_rating not between 1 and 5 then perform app.fail('Choose a rating'); end if;
  if length(trim(coalesce(p_body,''))) < 10 or length(p_body) > 2000 then perform app.fail('Write at least a sentence about the product'); end if;
  perform app.rate_limit('review:'||uid, 10, interval '1 day');
  insert into reviews(product_id,user_id,author,rating,title,body,verified_purchase)
  values (p_product,uid,coalesce(nullif((select full_name from customers where id=c),''),'CUTRUS customer'),p_rating,left(coalesce(p_title,''),100),trim(p_body),
    exists (select 1 from orders o join order_items i on i.order_id=o.id where o.user_id=uid and i.product_id=p_product and o.status='delivered'))
  on conflict (product_id,user_id) do update set rating=excluded.rating,title=excluded.title,body=excluded.body,status='pending',verified_purchase=excluded.verified_purchase;
  perform app.notify('review','Review awaiting moderation','', '/admin/reviews','content.manage');
end $$;

create or replace function public.contact_submit(p_name text, p_email text, p_phone text, p_subject text, p_message text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare em text := nullif(lower(trim(coalesce(p_email,''))),''); ph text := app.norm_phone(p_phone);
begin
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(coalesce(p_subject,''))) < 3 or length(trim(coalesce(p_message,''))) < 10 then perform app.fail('Please complete your name, subject and message'); end if;
  if length(p_message) > 4000 or length(p_name) > 100 or length(p_subject) > 160 then perform app.fail('Your message is too long'); end if;
  if em is not null and (em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(em)>160) then perform app.fail('Enter a valid email'); end if;
  if em is null and ph is null then perform app.fail('Give us an email or mobile number so we can reply'); end if;
  perform app.rate_limit('contact:'||coalesce(em,ph), 5, interval '1 hour');
  perform app.rate_limit('contact:all', 200, interval '1 hour');
  insert into support_messages(user_id,name,email,phone,subject,message) values (auth.uid(),trim(p_name),em,ph,trim(p_subject),trim(p_message));
  perform app.notify('support','New message: '||left(trim(p_subject),60), trim(p_name), '/admin/support','support.manage');
end $$;

create or replace function public.newsletter_subscribe(p_email text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare em text := lower(trim(coalesce(p_email,'')));
begin
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(em)>160 then perform app.fail('Enter a valid email address'); end if;
  perform app.rate_limit('news:'||em, 3, interval '1 day');
  perform app.rate_limit('news:all', 300, interval '1 hour');
  insert into newsletter_subscribers(email) values (em) on conflict (email) do update set status='subscribed';
end $$;

create or replace function public.page_get(p_slug text) returns jsonb language sql stable security definer set search_path = public, pg_temp as
$$ select jsonb_build_object('title',title,'body',body,'seo_description',seo_description) from pages where slug=p_slug and is_published $$;

create or replace function public.locations() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'districts',
    (select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'name',d.name,'upazilas',
       (select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'name',u.name) order by u.name),'[]') from upazilas u where u.district_id=d.id and u.is_active)) order by d.name),'[]')
     from districts d where d.division_id=v.id and d.is_active)) order by v.name),'[]') from divisions v where v.is_active $$;
