// PREVIEW/TEST DATA ONLY. Creates demo staff, customers and orders through the real database functions.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { call, lit, sql } from "./server.mjs";
import { ROOT } from "./build.mjs";

export async function seed(db, { orders = true } = {}) {
  await sql(db, readFileSync(path.join(ROOT, "supabase/seed_demo.sql"), "utf8"));
  const user = (email, name) => sql(db, `insert into auth.users(email,raw_user_meta_data) values (${lit(email)},${lit({ full_name: name })}) returning id`);
  const owner = await user("owner@cutrus.test", "Nadia Rahman"); const shopper = await user("shopper@cutrus.test", "Demo Shopper");
  await sql(db, "select app.bootstrap_super_admin('owner@cutrus.test')");
  await sql(db, `update staff set display_name='Nadia Rahman' where user_id=${lit(owner)}`);
  if (!orders) return { owner, shopper };
  const names = ["Ayesha", "Farzana", "Imran", "Sadia", "Tanvir", "Nusrat", "Rafi", "Mitu", "Shirin", "Karim", "Lamia", "Hasan"];
  const slugs = ["radiance-serum", "hydra-moisturizer", "matte-lipstick", "glow-foundation", "rose-eau-de-parfum", "repair-hair-ritual", "calm-home-candle"];
  const upazila = Number(await sql(db, "select id from upazilas where name='Dhanmondi'"));
  const [method] = await call(db, "shipping_options", { p_upazila: upazila, p_subtotal: 0 });
  for (let i = 0; i < 26; i++) {
    const variant = await sql(db, `select v.id from product_variants v join products p on p.id=v.product_id where p.slug=${lit(slugs[(i * 3) % (i % 3 ? 4 : 7)])} limit 1`);
    const cart = await call(db, "cart_update", { p_token: null, p_variant: variant, p_quantity: 1 + (i % 3 === 0 ? 1 : 0) }, i === 25 ? shopper : null);
    const pay = i % 4 === 3 ? "bkash" : "cod";
    const o = await call(db, "place_order", { p: { idempotency_key: randomUUID(), cart_token: cart.token, name: `${names[i % 12]} (demo)`, phone: `017${String(10000000 + (i % 12)).slice(0, 8)}`, address: "House 1, Road 2, demo address", upazila_id: upazila, shipping_method_id: method.id, payment_method: pay } }, i === 25 ? shopper : null);
    const id = await sql(db, `select id from orders where order_number=${lit(o.order_number)}`);
    const age = Math.max(0, 25 - i);
    if (pay === "bkash") {
      await call(db, "payment_submit", { p_ref: o.access_token, p_trx: `DEMO${1000 + i}`, p_sender: "01700000000" });
      if (i < 20) await call(db, "admin_payment_review", { p_payment: await sql(db, `select id from payments where order_id=${lit(id)}`), p_approve: true }, owner);
    }
    const steps = age > 6 ? ["confirmed", "processing", "shipped", "delivered"] : age > 3 ? ["confirmed", "processing"] : [];
    if (pay === "cod" || i < 20) for (const s of steps) await call(db, "admin_order_status", { p_order: id, p_status: s }, owner);
    if (steps.includes("delivered") && pay === "cod") await call(db, "admin_record_cod", { p_order: id, p_reference: `CASH${i}` }, owner);
    if (i === 22) await call(db, "admin_order_status", { p_order: id, p_status: "cancelled", p_note: "Demo cancellation" }, owner);
    for (const t of ["orders", "order_events", "payments"]) await sql(db, `update ${t} set created_at = created_at - interval '${age} days' where ${t === "orders" ? "id" : "order_id"}=${lit(id)}`);
    await sql(db, `update payments set reviewed_at = reviewed_at - interval '${age} days' where order_id=${lit(id)} and reviewed_at is not null`);
    await sql(db, `update customers set created_at = least(created_at, now() - interval '${age} days') where id=(select customer_id from orders where id=${lit(id)})`);
  }
  await sql(db, "delete from app.rate_limits");
  await call(db, "contact_submit", { p_name: "Demo Visitor", p_email: "visitor@example.test", p_phone: "", p_subject: "Delivery question", p_message: "This is a demo support message." });
  // Sample ratings so the preview can show the rating row. Clearly marked; never part of seed_demo.sql.
  await sql(db, `insert into reviews(product_id,user_id,author,rating,body,status) select id, ${lit(shopper)}, 'SAMPLE (preview data)', 4 + (length(slug)%2), 'Sample rating used only to preview the layout.', 'approved' from products where slug in ('radiance-serum','hydra-moisturizer','matte-lipstick','glow-foundation')`);
  return { owner, shopper };
}
