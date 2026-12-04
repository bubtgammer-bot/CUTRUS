-- CUTRUS 0002: helpers and Row Level Security.
create or replace function app.is_staff() returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from staff where user_id = auth.uid() and is_active) $$;

create or replace function app.has_perm(p text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from staff s join role_permissions r on r.role_key = s.role_key
   where s.user_id = auth.uid() and s.is_active and r.permission = p) $$;

create or replace function app.require_perm(p text) returns void language plpgsql stable security definer set search_path = public, pg_temp as
$$ begin if not app.has_perm(p) then raise exception 'You do not have permission for this action' using errcode = '42501'; end if; end $$;

create or replace function app.fail(msg text) returns void language plpgsql as
$$ begin raise exception '%', msg using errcode = 'P0001'; end $$;

create or replace function app.audit(p_action text, p_entity text, p_id text, p_detail jsonb default '{}') returns void
language sql security definer set search_path = public, pg_temp as
$$ insert into audit_logs(actor, actor_email, action, entity, entity_id, detail)
   values (auth.uid(), (select email from staff where user_id = auth.uid()), p_action, p_entity, p_id, coalesce(p_detail,'{}')) $$;

create or replace function app.notify(p_kind text, p_title text, p_body text, p_href text, p_perm text) returns void
language sql security definer set search_path = public, pg_temp as
$$ insert into notifications(kind,title,body,href,permission) values (p_kind,p_title,p_body,p_href,p_perm) $$;

create or replace function app.rate_limit(p_key text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window)); n int;
begin
  delete from app.rate_limits where window_start < now() - interval '2 days';
  insert into app.rate_limits(key, window_start) values (p_key, w)
  on conflict (key, window_start) do update set hits = app.rate_limits.hits + 1 returning hits into n;
  if n > p_max then perform app.fail('Too many attempts. Please wait a while and try again.'); end if;
end $$;

-- Normalises Bangladeshi mobile numbers to 01XXXXXXXXX; null if invalid.
create or replace function app.norm_phone(p text) returns text language sql immutable as
$$ select case when d ~ '^(88)?01[3-9][0-9]{8}$' then right(d, 11) end
   from (select regexp_replace(coalesce(p,''), '[^0-9]', '', 'g') as d) x $$;

-- RLS on everything. Browsers never write tables directly: all writes are SECURITY DEFINER functions.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('revoke all on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;
alter table app.rate_limits enable row level security;
revoke all on all sequences in schema public from anon, authenticated;

-- Public reference/catalog reads
grant select on public.categories, public.brands, public.pages, public.divisions, public.districts, public.upazilas to anon, authenticated;
create policy read_visible on public.categories for select using (is_visible);
create policy read_visible on public.brands for select using (is_visible);
create policy read_published on public.pages for select using (is_published);
create policy read_active on public.divisions for select using (is_active);
create policy read_active on public.districts for select using (is_active);
create policy read_active on public.upazilas for select using (is_active);

-- Signed-in customers may read their own rows
grant select on public.customers, public.customer_addresses, public.orders, public.order_items, public.wishlist_items, public.reviews to authenticated;
create policy own_customer on public.customers for select to authenticated using (user_id = auth.uid());
create policy own_address on public.customer_addresses for select to authenticated
  using (customer_id in (select id from public.customers where user_id = auth.uid()));
create policy own_order on public.orders for select to authenticated using (user_id = auth.uid());
create policy own_order_item on public.order_items for select to authenticated
  using (order_id in (select id from public.orders where user_id = auth.uid()));
create policy own_wishlist on public.wishlist_items for select to authenticated using (user_id = auth.uid());
create policy own_review on public.reviews for select to authenticated using (user_id = auth.uid());
