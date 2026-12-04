// End-to-end workflows: real pages + real server actions + real PostgreSQL, with Next.js replaced by shims.
import path from "node:path";
import { tmpdir } from "node:os";
import { build } from "./build.mjs";
import { call, serve, sql } from "./server.mjs";
import { seed } from "./fixtures.mjs";
import { open, overflow } from "./browser.mjs";

const DB = "cutrus_e2e";
const dist = path.join(tmpdir(), "cutrus-harness-e2e");
await build(dist); await seed(DB);
const { server, url } = await serve(DB, dist);
let passed = 0, failed = 0;
const check = (name, ok, extra = "") => { ok ? passed++ : failed++; console.log(ok ? "  ok  " : "  FAIL", name, ok ? "" : extra); };
const step = async (name, fn) => { try { const r = await fn(); check(name, r !== false); } catch (e) { check(name, false, e.message.split("\n").slice(0, 3).join(" | ")); } };
const until = async (q, want, ms = 8000) => { const end = Date.now() + ms; let v; do { v = await sql(DB, q); if (v === want) return true; await new Promise((r) => setTimeout(r, 150)); } while (Date.now() < end); throw new Error(`expected ${want}, got ${v}`); };
const ready = (p) => p.waitForFunction(() => window.__ready);
const see = (p, t) => p.getByText(t).first().waitFor({ timeout: 8000 });
const all = [];

const m = await open(url, { width: 390, height: 844 }); all.push(m); const p = m.page;
console.log("guest shopping");
await step("home renders", () => m.go("/"));
await step("bottom nav: Home active on /", async () => (await p.locator('nav[aria-label="Primary"] [aria-current="page"]').innerText()).includes("Home"));
for (const [route, label] of [["/categories", "Categories"], ["/wishlist", "Wishlist"], ["/orders", "Orders"], ["/account/login", "Profile"], ["/products/matte-lipstick", "Categories"]])
  await step(`bottom nav: ${label} active on direct load of ${route}`, async () => { await m.go(route); return (await p.locator('nav[aria-label="Primary"] [aria-current="page"]').innerText()).includes(label); });
await step("bottom nav: state survives refresh", async () => { await m.go("/wishlist"); await p.reload(); await ready(p); return (await p.locator('nav[aria-label="Primary"] [aria-current="page"]').innerText()).includes("Wishlist"); });
await step("add to bag from product card", async () => { await m.go("/"); await p.getByRole("button", { name: "Add Matte Lipstick to bag" }).first().click(); await p.locator('a[aria-label="Bag, 1 items"]').first().waitFor({ state: "attached" }); });
await step("guest wishlist toggle", async () => { await p.getByRole("button", { name: "Save Matte Lipstick to wishlist" }).first().click(); await p.getByRole("button", { name: "Remove Matte Lipstick from wishlist" }).first().waitFor(); await m.go("/wishlist"); await see(p, "Matte Lipstick"); });
await step("search finds a product", async () => { await m.go("/"); await p.fill('input[name="q"]:visible', "amber"); await p.press('input[name="q"]:visible', "Enter"); await p.waitForURL(/shop\?q=amber/); await ready(p); await see(p, "Amber Evening Mist"); });
await step("sale filter and price sort load", async () => { await m.go("/shop?sale=1&sort=price_asc"); await see(p, "Artist Brush Duo"); });
await step("product page: add quantity to bag", async () => { await m.go("/products/radiance-serum"); await p.getByRole("button", { name: /add to (bag|cart)/i }).first().click(); await see(p, "Added to your bag"); });
await step("cart shows both lines", async () => { await m.go("/cart"); await see(p, "Radiance Serum"); await see(p, "Matte Lipstick"); });
await step("guest checkout places a bKash order", async () => {
  await m.go("/checkout"); await p.fill('input[name="name"]', "E2E Guest"); await p.fill('input[name="phone"]', "01811111111"); await p.fill('[name="address"]', "Flat 4B, Road 7, Dhanmondi");
  const pick = async (label, text) => { const s = p.getByLabel(label, { exact: false }).first(); await s.selectOption({ label: text }); };
  await pick("Division", "Dhaka"); await pick("District", "Dhaka"); await pick("Upazila", "Dhanmondi");
  await p.locator("section", { hasText: "Delivery method" }).locator('input[type="radio"]').first().check(); await p.locator("label", { hasText: "bKash" }).locator('input[type="radio"]').check();
  await p.waitForTimeout(800); await p.getByRole("button", { name: "Confirm order" }).click(); await p.waitForURL(/\/order\//, { timeout: 15000 }); await ready(p);
  await until("select status||'/'||payment_status||'/'||total from orders where customer_name='E2E Guest'", await sql(DB, "select 'pending/unpaid/'||total from orders where customer_name='E2E Guest'"));
});
const orderUrl = new URL(p.url()).pathname;
await step("submitting a transaction ID does NOT mark paid", async () => { await m.go(orderUrl); await p.fill('input[name="trx"]', "E2ETRX001"); await p.fill('input[name="sender"]', "01811111111"); await p.getByRole("button", { name: /submit/i }).first().click(); await until("select payment_status from orders where customer_name='E2E Guest'", "submitted"); });
const number = await sql(DB, "select order_number from orders where customer_name='E2E Guest'");
await step("guest tracking with number + phone", async () => { await m.go("/track"); await p.fill('input[name="number"]', number); await p.fill('input[name="phone"]', "01811111111"); await p.press('input[name="phone"]', "Enter"); await p.waitForURL(/\/order\//); await ready(p); await see(p, number); });
await step("guest cancellation request", async () => { await m.go(orderUrl); await p.locator("summary", { hasText: "Request cancellation" }).click(); await p.locator('textarea[name="reason"]').fill("Ordered the wrong shade"); await p.getByRole("button", { name: "Send request" }).click(); await until("select count(*) from order_requests where kind='cancel'", "1"); });
await step("contact form reaches support inbox", async () => { await m.go("/contact"); await p.fill('[name="name"]', "E2E Visitor"); await p.fill('[name="email"]', "e2e@example.test"); await p.fill('[name="subject"]', "Question"); await p.fill('[name="message"]', "Do you deliver to Sylhet?"); await p.getByRole("button", { name: /send/i }).click(); await until("select count(*) from support_messages where name='E2E Visitor'", "1"); });
await step("newsletter subscribe", async () => { await m.go("/"); await p.fill('input[aria-label="Email address"]', "news@example.test"); await p.getByRole("button", { name: "Subscribe" }).click(); await until("select count(*) from newsletter_subscribers where email='news@example.test'", "1"); });
await step("admin pages refuse a guest", async () => { await p.goto(url + "/admin/orders"); await p.waitForURL(/admin\/login/); });

console.log("customer account");
const c = await open(url, { width: 390, height: 844 }); all.push(c);
await step("register", async () => { await c.go("/account/register"); const f = c.page; await f.fill('[name="name"], [name="full_name"]', "E2E Member"); await f.fill('[name="email"]', "member@example.test"); await f.fill('[name="password"]', "preview-password-123"); await f.press('[name="password"]', "Enter"); await until("select count(*) from auth.users where email='member@example.test'", "1"); await f.waitForURL((u) => !u.pathname.endsWith("register")); await ready(f); });
await step("account page loads for member", async () => { await c.go("/account"); await c.page.getByText("E2E Member").first().waitFor(); });
await step("signed-in non-staff cannot open admin", async () => { await c.page.goto(url + "/admin"); await c.page.waitForURL(/admin\/login/); });

console.log("admin");
const a = await open(url, { width: 1440, height: 900 }); all.push(a); const d = a.page;
await step("wrong password is rejected", async () => { await a.go("/admin/login"); await d.fill('[name="email"]', "owner@cutrus.test"); await d.fill('[name="password"]', "wrong-password"); await d.press('[name="password"]', "Enter"); await see(d, "Invalid login credentials"); });
await step("owner signs in", () => a.login());
const width = () => d.locator("aside").first().evaluate((e) => Math.round(e.getBoundingClientRect().width));
await step("sidebar collapses, content resizes, state persists", async () => { await a.go("/admin"); if ((await width()) !== 248) return false; await d.getByRole("button", { name: "Collapse sidebar" }).click(); await d.waitForTimeout(500); if ((await width()) !== 76) return false; await d.reload(); await ready(d); if ((await width()) !== 76) return false; await d.locator('aside a[aria-label="Orders"]').hover(); await d.waitForTimeout(300); const tip = await d.locator('[role="tooltip"]', { hasText: "Orders" }).first().evaluate((e) => getComputedStyle(e).opacity); await d.getByRole("button", { name: "Expand sidebar" }).click(); await d.waitForTimeout(500); return tip === "1" && (await width()) === 248; });
const oid = await sql(DB, "select id from orders where customer_name='E2E Guest'");
await step("admin verifies the manual payment", async () => { await a.go("/admin/payments?status=submitted"); await d.getByText("E2ETRX001").first().waitFor(); await d.getByRole("button", { name: "Verify", exact: true }).filter({ visible: true }).first().click(); await until(`select payment_status from orders where id='${oid}'`, "paid"); });
await step("admin approves cancellation; stock is released", async () => { await a.go(`/admin/orders/${oid}`); await d.getByRole("button", { name: /approve/i }).first().click(); await until(`select status from orders where id='${oid}'`, "cancelled"); await until(`select coalesce(sum(reserved_delta),0) from inventory_movements where order_id='${oid}'`, "0"); });
await step("invoice renders", async () => { await a.go(`/admin/orders/${oid}/invoice`); await see(d, number); });
await step("create a product in Product Studio", async () => {
  await a.go("/admin/products/new"); await d.getByLabel(/product name|^name/i).first().fill("E2E Velvet Balm");
  const slug = d.getByLabel(/slug/i).first(); await slug.fill("e2e-velvet-balm"); await d.getByLabel(/sku/i).first().fill("E2E-BALM"); await d.getByLabel(/^(regular )?price/i).first().fill("640");
  await d.getByRole("button", { name: "Save product" }).click(); await until("select count(*) from products where slug='e2e-velvet-balm'", "1");
});
await step("generic manager creates a coupon", async () => { await a.go("/admin/manage/coupons/new"); await d.fill('[name="code"]', "E2E10"); await d.selectOption('[name="kind"]', "percent"); await d.fill('[name="value"]', "10"); await d.getByRole("button", { name: /save|create/i }).first().click(); await until("select count(*) from coupons where code='E2E10'", "1"); });
await step("content edit reaches the storefront", async () => { const id = await sql(DB, "select id from banners where placement='hero' order by position limit 1"); await a.go(`/admin/manage/banners/${id}`); await d.fill('[name="title"]', "Edited From Admin"); await d.getByRole("button", { name: /save/i }).first().click(); await until(`select title from banners where id=${id}`, "Edited From Admin"); await m.go("/"); await see(p, "Edited From Admin"); });
await step("media upload through Product Studio", async () => { const pid = await sql(DB, "select id from products where slug='e2e-velvet-balm'"); await a.go(`/admin/products/${pid}`); const input = d.locator('input[type="file"]').first(); await input.setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000000d49484452", "hex") }); await d.waitForTimeout(300); await d.getByRole("button", { name: "Save product" }).click(); await until(`select count(*) from product_media where product_id='${pid}' and url like '%/storage/v1/object/public/media/%'`, "1"); });
await step("disguised file upload is refused", async () => { await d.locator('input[type="file"]').first().setInputFiles({ name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") }); await d.getByRole("button", { name: "Save product" }).click(); await see(d, "Allowed files"); });

await step("staff role limits navigation and pages", async () => {
  await a.go("/admin/team"); await sql(DB, "select 1");
  const owner = await sql(DB, "select id from auth.users where email='owner@cutrus.test'");
  await call(DB, "admin_staff_save", { p_email: "member@example.test", p_role: "fulfilment" }, owner);
  const f = await open(url, { width: 1440, height: 900 }); all.push(f); await f.login("member@example.test");
  await f.go("/admin"); if (await f.page.locator('aside a', { hasText: "Staff & Roles" }).count()) return false;
  await f.page.goto(url + "/admin/team"); await f.page.waitForURL(/admin\/denied/); return true;
});
await step("admin mobile drawer opens and navigates", async () => { const s = await open(url); all.push(s); await s.login(); await s.go("/admin"); await s.page.getByRole("button", { name: "Open menu" }).click(); await s.page.getByRole("dialog").getByRole("link", { name: "Inventory" }).click(); await s.page.waitForURL(/admin\/inventory/); return true; });
await step("staff notification preferences are saved", async () => { await a.go("/admin/security"); await d.locator('input[name="show"][value="stock"]').uncheck(); await d.getByRole("button", { name: "Save preferences" }).click(); await until("select array_to_string(muted_kinds,',') from staff where email='owner@cutrus.test'", "stock"); });
await step("stock adjustment is recorded", async () => { await a.go("/admin/inventory"); const before = await sql(DB, "select count(*) from inventory_movements where kind='adjustment'"); const f = d.locator("form", { has: d.locator('input[name="delta"]') }).filter({ visible: true }).first(); if (!(await f.count())) { await d.locator("summary").filter({ hasText: /adjust/i }).first().click(); } await d.locator('input[name="delta"]:visible').first().fill("4"); await d.locator('input[name="reason"]:visible').first().fill("Count correction"); await d.locator("form", { has: d.locator('input[name="delta"]') }).filter({ visible: true }).first().locator("button").click(); await until("select count(*) from inventory_movements where kind='adjustment'", String(Number(before) + 1)); });
console.log("offline");
await step("service worker serves the offline page and caches no HTML or data", async () => {
  const s = await open(url); all.push(s); await s.go("/account/login");
  await s.page.evaluate(async () => { await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready; });
  await s.page.reload(); await s.page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cached = await s.page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)))).flat());
  await s.context.setOffline(true); await s.page.goto(url + "/account"); const text = await s.page.locator("body").innerText(); await s.context.setOffline(false);
  s.problems.length = 0;
  return /offline/i.test(text) && cached.every((c) => c === "/offline.html" || /^\/(art|icons)\//.test(c));
});
console.log("every page, several widths");
const pid = await sql(DB, "select id from products limit 1"); const cid = await sql(DB, "select id from customers limit 1");
const pub = ["/", "/shop", "/categories", "/products/velvet-mini-tote", "/collections/glow-edit", "/cart", "/checkout", "/wishlist", "/orders", "/track", "/contact", "/notifications", "/account/login", "/account/register", "/account/forgot", ...["about", "faq", "privacy", "terms", "shipping", "returns", "support"].map((s) => `/pages/${s}`)];
const adm = ["/admin", "/admin/orders", `/admin/orders/${oid}`, "/admin/payments", "/admin/products", `/admin/products/${pid}`, "/admin/inventory", "/admin/customers", `/admin/customers/${cid}`, "/admin/reports", "/admin/team", "/admin/audit", "/admin/security", "/admin/notifications", "/admin/search?q=rose",
  ...["categories", "brands", "collections", "coupons", "campaigns", "subscribers", "shipping_zones", "shipping_methods", "divisions", "districts", "upazilas", "banners", "home_sections", "pages", "nav_links", "reviews", "support", "payment_methods", "settings"].map((r) => `/admin/manage/${r}`)];
for (const [w, h] of [[360, 760], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
  const s = await open(url, { width: w, height: h }); all.push(s); const bad = [];
  const visit = async (r) => { await s.go(r); const o = await overflow(s.page); if (o.length) bad.push(`${r}: ${o[0]}`); const t = await s.page.locator("#root").innerText(); if (!t.trim() || /Page not found|Request failed/.test(t)) bad.push(`${r}: broken page`); };
  for (const r of pub) await visit(r);
  await s.login(); for (const r of adm) await visit(r);
  check(`${pub.length + adm.length} pages at ${w}px: render, no horizontal overflow`, bad.length === 0, "\n    " + bad.join("\n    "));
}
const problems = [...new Set(all.flatMap((x) => x.problems))];
check("no uncaught errors or server/client boundary violations", problems.length === 0, "\n    " + problems.slice(0, 15).join("\n    "));
for (const x of all) await x.browser.close(); server.close();
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
