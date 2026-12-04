-- OPTIONAL demonstration catalogue. Do NOT run on a real store (or delete these products afterwards).
-- Artwork is original CUTRUS vector placeholder art. No reviews, orders or ratings are seeded.
do $$
declare r record; pid uuid; vid uuid; i int; sizes text[]; s text;
begin
  insert into brands(name,slug) values ('CUTRUS Atelier','cutrus-atelier'),('CUTRUS Home','cutrus-home') on conflict do nothing;
  for r in select * from (values
    ('Radiance Serum','radiance-serum','skincare','cutrus-atelier','Brightening & Glow','p-serum',1250,1090,true,true,''),
    ('Hydra Moisturizer','hydra-moisturizer','skincare','cutrus-atelier','24H Hydration','p-jar',990,null,true,false,''),
    ('Matte Lipstick','matte-lipstick','makeup','cutrus-atelier','Long Lasting Color','p-lipstick',750,null,true,true,''),
    ('Glow Foundation','glow-foundation','makeup','cutrus-atelier','Natural Finish','p-foundation',1350,1150,true,false,''),
    ('Rose Eau de Parfum','rose-eau-de-parfum','fragrance','cutrus-atelier','Soft floral, 50 ml','p-perfume',2450,null,true,true,''),
    ('Amber Evening Mist','amber-evening-mist','fragrance','cutrus-atelier','Warm amber notes','p-perfume-amber',1680,1490,false,true,''),
    ('Silk Face Cream','silk-face-cream','skincare','cutrus-atelier','Daily comfort','p-tube',890,null,false,true,''),
    ('Repair Hair Ritual','repair-hair-ritual','haircare','cutrus-atelier','Smooth and nourish','p-pump',1120,null,true,false,''),
    ('Artist Brush Duo','artist-brush-duo','tools','cutrus-atelier','Blend and contour','p-brush',680,590,false,false,''),
    ('Velvet Mini Tote','velvet-mini-tote','fashion','cutrus-atelier','Everyday carry','p-bag',1990,null,true,true,'size'),
    ('Calm Home Candle','calm-home-candle','lifestyle','cutrus-home','40 hour burn','p-candle',850,null,false,false,''),
    ('Soft Focus Compact','soft-focus-compact','makeup','cutrus-atelier','Weightless powder','p-compact',920,null,false,true,''),
    ('Gentle Family Balm','gentle-family-balm','family','cutrus-home','For dry patches','p-jar-cream',540,null,false,false,''),
    ('Rose Renewal Serum','rose-renewal-serum','skincare','cutrus-atelier','Evening repair','p-serum-rose',1390,null,false,true,'')
  ) as t(name,slug,cat,brand,short,art,price,sale,featured,fresh,variants) loop
    insert into products(name,slug,category_id,brand_id,short_description,description,specifications,tags,status,is_featured,is_new,is_trending,is_seasonal)
    values (r.name,r.slug,(select id from categories where slug=r.cat),(select id from brands where slug=r.brand),r.short,
      'Demonstration product used to preview the CUTRUS storefront. Replace this text with the real product description before selling.',
      '{"Origin":"Demo data","Note":"Replace with real specifications"}', array['demo'], 'active', r.featured, r.fresh, r.featured and r.fresh, r.cat in ('fragrance','lifestyle'))
    returning id into pid;
    insert into product_media(product_id,url,alt,position) values (pid,'/art/'||r.art||'.svg',r.name,1);
    sizes := case when r.variants='size' then array['S','M','L'] else array[''] end; i := 0;
    foreach s in array sizes loop
      i := i+1;
      insert into product_variants(product_id,sku,size,color,color_hex,price,sale_price,stock_on_hand,position)
      values (pid, upper(r.slug)||case when s<>'' then '-'||s else '' end, s, case when s<>'' then 'Wine' else '' end, case when s<>'' then '#7a2540' end,
        r.price, r.sale::numeric, case r.slug when 'gentle-family-balm' then 0 when 'artist-brush-duo' then 3 else 40 end, i) returning id into vid;
      insert into inventory_movements(variant_id,kind,on_hand_delta,reason) select vid,'initial',stock_on_hand,'Demo opening stock' from product_variants where id=vid and stock_on_hand>0;
    end loop;
  end loop;
  insert into collections(name,slug,description,image_url,is_featured,position) values
    ('The Glow Edit','glow-edit','Serums and creams','/art/p-serum.svg',true,1),('Evening Scents','evening-scents','Warm fragrance','/art/p-perfume-amber.svg',true,2),('Gifts Under ৳1000','gifts','Thoughtful and small','/art/p-candle.svg',true,3);
  insert into collection_products(collection_id,product_id) select c.id,p.id from collections c join products p on
    (c.slug='glow-edit' and p.slug in ('radiance-serum','hydra-moisturizer','silk-face-cream','rose-renewal-serum'))
    or (c.slug='evening-scents' and p.slug in ('rose-eau-de-parfum','amber-evening-mist'))
    or (c.slug='gifts' and p.slug in ('matte-lipstick','calm-home-candle','soft-focus-compact','gentle-family-balm'));
  update banners set title='Up to 15% Off', body='On selected beauty essentials', badge='15% OFF', cta_label='Grab Now', cta_href='/shop?sale=1' where placement='promo';
  update payment_methods set is_active=true, account_number=case code when 'bkash' then '01XXXXXXXXX (demo)' else account_number end where code in ('cod','bkash');
end $$;
