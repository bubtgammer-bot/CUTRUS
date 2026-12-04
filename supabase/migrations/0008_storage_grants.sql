-- CUTRUS 0008: storage bucket and function privileges. Apply last.
create or replace function public.can_upload() returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select app.has_perm('products.manage') or app.has_perm('content.manage') $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('media','media',true,8388608,array['image/jpeg','image/png','image/webp','image/avif','video/mp4','model/gltf-binary'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy media_staff_insert on storage.objects for insert to authenticated with check (bucket_id='media' and (public.can_upload()));
create policy media_staff_delete on storage.objects for delete to authenticated using (bucket_id='media' and (public.can_upload()));

-- Supabase grants EXECUTE to API roles by default. Remove that, then allow-list.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke all on schema app from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p where p.pronamespace='public'::regnamespace
      and not exists (select 1 from pg_depend d where d.objid=p.oid and d.deptype='e') loop
    if f.proname in ('catalog_search','catalog_facets','site_chrome','home_payload','product_detail','products_by_slugs','collection_get',
        'cart_get','cart_update','shipping_options','checkout_quote','place_order','order_view','order_track','payment_submit','order_request',
        'contact_submit','newsletter_subscribe','locations','customer_feed','page_get') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname = 'gateway_confirm' then execute format('grant execute on function %s to service_role', f.sig);
    else execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
