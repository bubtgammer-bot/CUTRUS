#!/usr/bin/env python3
"""Behaviour tests for the CUTRUS database. Run tests/db/setup.sh first (or `npm run test:db`)."""
import json, os, subprocess, sys, uuid
from concurrent.futures import ThreadPoolExecutor
DB = os.environ.get("TEST_DB", "cutrus_test")
ENV = {**os.environ, "PGHOST": os.environ.get("PGHOST", "/tmp/cutrus-pg"), "PGPORT": os.environ.get("PGPORT", "55432"), "PGUSER": "postgres"}
passed = failed = 0

class DbError(Exception): pass

def q(v):
    if v is None: return "null"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, (dict,)): v = json.dumps(v)
    if isinstance(v, list): return "array[%s]" % ",".join(map(q, v))
    return "'" + str(v).replace("'", "''") + "'"

def sql(text, role=None, user=None):
    pre = ""
    if role:
        claims = json.dumps({"sub": user, "role": role}) if user else ""
        pre = f"set request.jwt.claims = {q(claims)}; set role {role};\n"
    p = subprocess.run(["psql", "-qtAX", "-v", "ON_ERROR_STOP=1", "-d", DB], input=pre + text, capture_output=True, text=True, env=ENV)
    if p.returncode: raise DbError(p.stderr.strip().split("ERROR:  ")[-1].split("\n")[0])
    return p.stdout.strip()

def rpc(fn, user=None, role=None, **args):
    role = role or ("authenticated" if user else "anon")
    out = sql(f"select to_jsonb({fn}({','.join(f'{k} => {q(v)}' for k, v in args.items())}));", role, user)
    return json.loads(out) if out else None

def check(name, cond, extra=""):
    global passed, failed
    if cond: passed += 1; print("  ok  ", name)
    else: failed += 1; print("  FAIL", name, extra)

def rejects(name, fn, contains=""):
    try: fn(); check(name, False, "(no error raised)")
    except DbError as e: check(name, contains.lower() in str(e).lower(), f"-> {e}")

def user(email):
    return sql(f"insert into auth.users(email) values ({q(email)}) returning id;")

print("setup")
admin = user("owner@example.test"); clerk = user("clerk@example.test"); shopper = user("shopper@example.test"); other = user("other@example.test")
check("bootstrap super admin", "created" in sql("select app.bootstrap_super_admin('owner@example.test');"))
rejects("bootstrap only once", lambda: sql("select app.bootstrap_super_admin('clerk@example.test');"), "already exists")
rpc("admin_staff_save", admin, p_email="clerk@example.test", p_role="fulfilment")
cat = int(sql("select id from categories where slug='skincare';"))
def make_product(slug, stock, price=1000, sale=None):
    return rpc("admin_product_save", admin, p={"name": "Test " + slug, "slug": slug, "category_id": cat, "status": "active",
        "variants": [{"sku": slug.upper(), "price": price, "sale_price": sale, "stock": stock}]})
pid = make_product("serum", 5, 1000, 900)
vid = sql(f"select id from product_variants where product_id='{pid}';")
dhanmondi = int(sql("select id from upazilas where name='Dhanmondi';"))
method = rpc("shipping_options", p_upazila=dhanmondi, p_subtotal=0)[0]

def cart(variant, n): return rpc("cart_update", p_token=None, p_variant=variant, p_quantity=n)["token"]
def order(token, key=None, phone="01712345678", pay="cod", **extra):
    return rpc("place_order", p={"cart_token": token, "idempotency_key": key or str(uuid.uuid4()), "name": "Test Buyer", "phone": phone,
        "address": "House 1, Road 2, Block C", "upazila_id": dhanmondi, "shipping_method_id": method["id"], "payment_method": pay, **extra})
stock = lambda v=vid: tuple(map(int, sql(f"select stock_on_hand||','||stock_reserved from product_variants where id='{v}';").split(",")))

print("reference data")
check("8 divisions", sql("select count(*) from divisions;") == "8")
check("64 districts", sql("select count(*) from districts;") == "64")
check("upazilas present for every district", sql("select count(*) from districts d where not exists (select 1 from upazilas u where u.district_id=d.id);") == "0")
check("Dhaka thana uses inside-city rate", method["fee"] == 70)

print("security")
rejects("anon cannot read orders table", lambda: sql("select * from orders;", "anon"), "permission denied")
rejects("anon cannot update prices", lambda: sql("update product_variants set price=1;", "anon"), "permission denied")
rejects("customer cannot insert staff", lambda: sql(f"insert into staff(user_id,email,role_key) values ('{shopper}','x','super_admin');", "authenticated", shopper), "permission denied")
rejects("anon cannot call admin rpc", lambda: rpc("admin_dashboard"), "permission denied")
rejects("customer cannot call admin rpc", lambda: rpc("admin_dashboard", shopper), "permission")
rejects("anon cannot confirm gateway payment", lambda: rpc("gateway_confirm", p_order_number="x", p_method="sslcommerz", p_provider_ref="y", p_amount=1, p_currency="BDT"), "permission denied")
rejects("app schema hidden from anon", lambda: sql("select app.bootstrap_super_admin('shopper@example.test');", "anon"), "permission denied")
rejects("fulfilment cannot edit products", lambda: rpc("admin_product_save", clerk, p={"name": "zz", "slug": "zz", "variants": []}), "permission")
rejects("fulfilment cannot manage staff", lambda: rpc("admin_team", clerk), "permission")
check("fulfilment sees no revenue", rpc("admin_dashboard", clerk)["revenue"] is None)
rejects("generic save is permission checked", lambda: rpc("admin_save", clerk, p_resource="coupons", p_id=None, p_data={"code": "FREE", "kind": "fixed"}), "permission")
rejects("every public table has RLS", lambda: sql("do $$ begin if exists (select 1 from pg_tables where schemaname='public' and not rowsecurity) then null; else raise exception 'all-rls'; end if; end $$;"), "all-rls")

print("cart and checkout")
rejects("cannot add more than stock", lambda: cart(vid, 6), "left in stock")
t = cart(vid, 2); j = rpc("cart_get", p_token=t)
check("server price uses sale price", j["subtotal"] == 1800)
rejects("invalid phone rejected", lambda: order(t, phone="12345"), "mobile")
rejects("stale total rejected", lambda: order(t, expected_total=5), "prices changed")
rejects("inactive payment method rejected", lambda: order(t, pay="bkash"), "payment method")
key = str(uuid.uuid4()); o = order(t, key)
check("order placed", o["order_number"].startswith("CT-"))
check("stock reserved not deducted", stock() == (5, 2))
again = order(t, key)
check("retry returns same order", again["duplicate"] and again["order_number"] == o["order_number"])
check("retry reserves nothing more", stock() == (5, 2))
view = rpc("order_view", p_ref=o["access_token"])
check("total computed on server", view["total"] == 1870)
check("tracking needs matching phone", rpc("order_track", p_number=o["order_number"], p_phone="01999999999") is None)
check("tracking works with phone", rpc("order_track", p_number=o["order_number"], p_phone="+8801712345678")["total"] == 1870)
rejects("order number alone is not enough", lambda: rpc("order_view", p_ref=o["order_number"]), "not found")
rejects("another user cannot view", lambda: rpc("order_view", other, p_ref=o["order_number"]), "not found")

print("lifecycle")
oid = sql(f"select id from orders where order_number='{o['order_number']}';")
rejects("cannot skip to delivered", lambda: rpc("admin_order_status", admin, p_order=oid, p_status="delivered"), "cannot move")
for s in ["confirmed", "processing", "shipped"]: rpc("admin_order_status", clerk, p_order=oid, p_status=s)
check("shipping deducts stock", stock() == (3, 0))
rejects("COD cash only after delivery", lambda: rpc("admin_record_cod", admin, p_order=oid, p_reference="R1"), "after")
rpc("admin_order_status", clerk, p_order=oid, p_status="delivered"); rpc("admin_record_cod", admin, p_order=oid, p_reference="R1")
check("revenue is from real payments", rpc("admin_dashboard", admin)["revenue"] == 1870)
rejects("cannot refund more than paid", lambda: rpc("admin_refund", admin, p_order=oid, p_amount=5000, p_method="bkash", p_reference="RF1"), "between")
rpc("order_request", p_ref=o["access_token"], p_kind="return", p_reason="Wrong shade received")
rid = int(sql(f"select id from order_requests where order_id='{oid}';"))
rpc("admin_request_resolve", admin, p_request=rid, p_action="approve"); rpc("admin_request_resolve", admin, p_request=rid, p_action="complete")
check("return restocks", stock() == (5, 0))
rpc("admin_refund", admin, p_order=oid, p_amount=1870, p_method="bkash", p_reference="RF1")
rejects("duplicate refund blocked", lambda: rpc("admin_refund", admin, p_order=oid, p_amount=1, p_method="bkash", p_reference="RF1"))
check("revenue nets refunds", rpc("admin_dashboard", admin)["revenue"] == 0)

print("manual payments")
sql("update payment_methods set is_active=true, account_number='01700000000' where code in ('bkash','sslcommerz');")
a = order(cart(vid, 1), pay="bkash", phone="01811111111"); aid = sql(f"select id from orders where order_number='{a['order_number']}';")
rpc("payment_submit", p_ref=a["access_token"], p_trx="ABC123XYZ", p_sender="01811111111")
check("submission is not success", rpc("order_view", p_ref=a["access_token"])["payment_status"] == "submitted")
b = order(cart(vid, 1), pay="bkash", phone="01822222222")
rejects("reused transaction id blocked", lambda: rpc("payment_submit", p_ref=b["access_token"], p_trx="abc123xyz", p_sender="01822222222"), "already")
rpc("admin_order_status", admin, p_order=aid, p_status="confirmed")
rejects("unpaid manual order cannot be processed", lambda: rpc("admin_order_status", admin, p_order=aid, p_status="processing"), "verify payment")
payid = sql(f"select id from payments where order_id='{aid}';")
rejects("clerk cannot verify payments", lambda: rpc("admin_payment_review", clerk, p_payment=payid, p_approve=True), "permission")
rpc("admin_payment_review", admin, p_payment=payid, p_approve=True)
rejects("payment reviewed once", lambda: rpc("admin_payment_review", admin, p_payment=payid, p_approve=True), "already")
rpc("admin_order_status", admin, p_order=aid, p_status="processing")
before = stock(); rpc("admin_order_status", admin, p_order=aid, p_status="cancelled")
check("cancel releases reservation", stock()[1] == before[1] - 1)
g = order(cart(vid, 1), pay="sslcommerz", phone="01833333333")
rejects("gateway amount mismatch", lambda: rpc("gateway_confirm", role="service_role", p_order_number=g["order_number"], p_method="sslcommerz", p_provider_ref="V1", p_amount=1, p_currency="BDT"), "mismatch")
tot = rpc("order_view", p_ref=g["access_token"])["total"]
args = dict(role="service_role", p_order_number=g["order_number"], p_method="sslcommerz", p_provider_ref="V1", p_amount=tot, p_currency="BDT")
check("gateway confirm", rpc("gateway_confirm", **args) == "paid"); check("gateway replay is idempotent", rpc("gateway_confirm", **args) == "duplicate")

print("coupons, campaigns, inventory")
rpc("admin_save", admin, p_resource="coupons", p_id=None, p_data={"code": "ONCE", "kind": "percent", "value": 10, "usage_limit": 1})
c1 = order(cart(vid, 1), phone="01844444444", coupon="once")
check("coupon applied", rpc("order_view", p_ref=c1["access_token"])["discount"] == 90)
rejects("coupon usage limit", lambda: order(cart(vid, 1), phone="01855555555", coupon="ONCE"), "fully used")
rpc("admin_save", admin, p_resource="campaigns", p_id=None, p_data={"name": "Sale", "percent_off": 30, "category_id": cat})
check("campaign changes server price", rpc("product_detail", p_slug="serum")["price"] == 700)
rejects("cannot adjust below reserved", lambda: rpc("admin_adjust_stock", admin, p_variant=vid, p_delta=-100, p_reason="count"), "reserved")
rpc("admin_adjust_stock", admin, p_variant=vid, p_delta=10, p_reason="Restock delivery")
check("adjustment logged", int(sql("select count(*) from inventory_movements where kind='adjustment';")) == 1)
thr = make_product("threshold", 6); tv = sql(f"select id from product_variants where product_id='{thr}';"); order(cart(tv, 1), phone="01877777777")
check("low stock notification raised", int(sql("select count(*) from notifications where kind='stock';")) > 0)
rejects("ordered product cannot be deleted", lambda: sql(f"select admin_products_bulk(array['{pid}']::uuid[],'delete');", "authenticated", admin), "order history")

print("concurrency")
last = make_product("last-one", 3); lv = sql(f"select id from product_variants where product_id='{last}';")
tokens = [cart(lv, 1) for _ in range(12)]
def attempt(i):
    try: order(tokens[i], phone=f"019000000{i:02d}"); return True
    except DbError as e: return False if "stock" in str(e).lower() else str(e)
with ThreadPoolExecutor(12) as ex: res = list(ex.map(attempt, range(12)))
check("12 buyers, 3 units: exactly 3 succeed", res.count(True) == 3 and res.count(False) == 9, res)
check("no oversell", stock(lv) == (3, 3))
d = make_product("dup", 10); dv = sql(f"select id from product_variants where product_id='{d}';"); dt = cart(dv, 1); dk = str(uuid.uuid4())
with ThreadPoolExecutor(6) as ex: res = list(ex.map(lambda _: order(dt, dk, phone="01911111111"), range(6)))
check("6 identical submits create one order", len({r["order_number"] for r in res}) == 1 and stock(dv) == (10, 1))

print("accounts, content, admin views")
mine = rpc("cart_update", shopper, p_token=None, p_variant=dv, p_quantity=1)
s = rpc("place_order", shopper, p={"cart_token": mine["token"], "idempotency_key": str(uuid.uuid4()), "name": "Shopper", "phone": "01766666666", "address": "Flat 4B, Lake View", "upazila_id": dhanmondi, "shipping_method_id": method["id"], "payment_method": "cod"})
check("owner sees order history", len(rpc("my_orders", shopper)) == 1); check("others see none", rpc("my_orders", other) == [])
check("RLS limits rows to owner", sql("select count(*) from orders;", "authenticated", shopper) == "1")
check("wishlist toggles", rpc("wishlist_toggle", shopper, p_product=d) is True)
rpc("review_submit", shopper, p_product=d, p_rating=5, p_title="Good", p_body="Lovely texture and quick delivery.")
check("reviews hidden until approved", rpc("product_detail", p_slug="dup")["review_count"] == 0)
rpc("address_save", shopper, p={"recipient": "Shopper", "phone": "01766666666", "upazila_id": dhanmondi, "address_line": "Flat 4B, Lake View", "is_default": True})
check("address book", len(rpc("account_get", shopper)["addresses"]) == 1)
rpc("contact_submit", p_name="Visitor", p_email="v@example.test", p_phone="", p_subject="Question", p_message="Do you deliver to Sylhet?")
for _ in range(2): rpc("newsletter_subscribe", p_email="n@example.test")
check("newsletter deduplicates", sql("select count(*) from newsletter_subscribers;") == "1")
for v in ["orders", "requests", "payments", "refunds", "customers", "products", "inventory", "movements", "audit", "notifications"]:
    check(f"admin view {v}", "items" in rpc("admin_query", admin, p_view=v, p={}))
for r in sql("select name from app.resources;").split():
    check(f"admin resource {r}", "items" in rpc("admin_list", admin, p_resource=r))
for k in ["sales", "revenue", "products", "inventory", "customers", "payments", "orders", "coupons"]:
    check(f"report {k}", isinstance(rpc("admin_report", admin, p_kind=k, p_from="2000-01-01", p_to="2100-01-01"), list))
bid = rpc("admin_save", admin, p_resource="brands", p_id=None, p_data={"name": "House", "slug": "house", "id": 999})
rpc("admin_save", admin, p_resource="brands", p_id=bid, p_data={"name": "House Label"}); check("generic update", rpc("admin_get", admin, p_resource="brands", p_id=bid)["name"] == "House Label")
check("non-whitelisted columns ignored", bid != "999")
rpc("admin_delete", admin, p_resource="brands", p_id=bid)
rejects("category cannot parent itself", lambda: rpc("admin_save", admin, p_resource="categories", p_id=str(cat), p_data={"parent_id": cat}), "inside itself")
rejects("cannot change own role", lambda: rpc("admin_staff_save", admin, p_email="owner@example.test", p_role="manager"), "own role")
h = rpc("home_payload"); check("home payload has sections", len(h["sections"]) > 5)
check("catalog search and sort", rpc("catalog_search", p={"q": "test", "sort": "price_asc", "stock": "1"})["total"] >= 2)
check("search escapes wildcards", rpc("catalog_search", p={"q": "%"})["total"] == 0)
for fn in ["site_chrome", "catalog_facets", "locations", "customer_feed"]: check(fn, rpc(fn) is not None)
rpc("admin_prefs_save", admin, p_muted=["order"])
check("muted alerts are hidden", all(n["kind"] != "order" for n in rpc("admin_query", admin, p_view="notifications", p={})["items"]) and rpc("admin_me", admin)["muted"] == ["order"])
rejects("unknown alert type refused", lambda: rpc("admin_prefs_save", admin, p_muted=["nope"]), "Unknown")
rejects("anonymous cannot save preferences", lambda: rpc("admin_prefs_save", p_muted=[]))
check("audit trail recorded", int(sql("select count(*) from audit_logs;")) > 10)
print(f"\n{passed} passed, {failed} failed"); sys.exit(1 if failed else 0)
