import Link from "next/link";
import { Icon } from "@/components/icons";
import { Bars } from "./Charts";
import { Status, Tabs } from "./ui";
import { dateTime, taka } from "@/lib/format";
import type { AdminMe, Dashboard } from "@/lib/types";

/* Phone layout after the reference: segmented tabs, one dark summary card, a three-up tile grid and a bar chart. */
export function DashboardMobile({ d, me, range, tab }: { d: Dashboard; me: AdminMe; range: string; tab: string }) {
  const href = (t: string) => `/admin?tab=${t}&range=${range}`;
  const money = d.can_see_money;
  const half = Math.floor(d.series.length / 2);
  const sum = (a: Dashboard["series"]) => a.reduce((x, s) => x + (money ? s.revenue : s.orders), 0);
  const prev = sum(d.series.slice(0, half)), now = sum(d.series.slice(half));
  const change = prev > 0 ? ((now - prev) / prev) * 100 : null;
  const tile = "card flex min-h-[104px] flex-col items-center justify-center gap-1 p-2 text-center";
  const tiles: [string, string, string | number, string][] = tab === "payments"
    ? d.by_method.map((m) => ["/admin/payments", m.name, taka(m.amount), `${m.paid}/${m.orders} paid`])
    : tab === "stock" ? [["/admin/inventory", "Units", d.inventory.units, "on hand"], ["/admin/inventory", "Reserved", d.inventory.reserved, "for orders"], ["/admin/inventory", "SKUs", d.inventory.skus, "active"], ["/admin/inventory?status=low", "Low", d.inventory.low, "restock soon"], ["/admin/inventory?status=out", "Out", d.inventory.out, "unavailable"], ["/admin/products", "Products", d.active_products, "published"]]
    : [["/admin/orders?status=pending", "Pending", d.pending, "orders"], ["/admin/orders?status=delivered", "Completed", d.completed, "in period"], ["/admin/orders?status=cancelled", "Cancelled", d.cancelled, "in period"], ["/admin/customers", "Customers", d.customers, `+${d.new_customers}`], ["/admin/inventory?status=low", "Low stock", d.inventory.low + d.inventory.out, "SKUs"], ["/admin/reports", "Avg. order", taka(d.aov), "in period"]];
  const button = "grid min-h-10 place-items-center rounded-full text-xs font-semibold";
  return (
    <div className="space-y-4">
      <Tabs current={href(tab)} items={[[href("overview"), "Overview"], [href("orders"), "Orders"], [href("payments"), "Payments"], [href("stock"), "Stock"]]} />
      <div className="flex items-center justify-between"><h1 className="!font-sans text-xl font-bold">Your Dashboard</h1>
        <nav aria-label="Period" className="flex gap-1">{["7", "30", "90"].map((r) => <Link key={r} href={`/admin?tab=${tab}&range=${r}`} className={`pill ${r === range ? "bg-wine text-white" : "bg-white"}`}>{r}d</Link>)}</nav></div>
      <section className="rounded-3xl bg-gradient-to-br from-charcoal to-[#150c10] p-5 text-white shadow-lift" aria-label="Summary">
        <dl className="grid grid-cols-[1.4fr_1fr_1fr] gap-2 text-center">
          <div><dt className="text-[11px] text-white/70">Revenue (BDT)</dt><dd className="mt-1 truncate text-2xl font-bold text-champagne">{money ? taka(d.revenue) : "—"}</dd></div>
          <div><dt className="text-[11px] text-white/70">Orders</dt><dd className="mt-1 text-2xl font-bold">{d.orders}</dd></div>
          <div><dt className="text-[11px] text-white/70">To verify</dt><dd className="mt-1 text-2xl font-bold">{d.to_verify}</dd></div></dl>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {me.permissions.includes("products.manage") && <Link href="/admin/products/new" className={`${button} bg-white/20`}>Add item</Link>}
          {me.permissions.includes("orders.manage") && <Link href="/admin/orders" className={`${button} bg-black`}>Orders</Link>}
          {me.permissions.includes("payments.manage") && <Link href="/admin/payments?status=submitted" className={`${button} bg-black`}>Verify</Link>}
        </div>
      </section>
      {tab !== "orders" && <section><div className="mb-2 flex items-center justify-between"><h2 className="!font-sans text-sm font-bold">{tab === "payments" ? "Payment methods" : tab === "stock" ? "Inventory" : "At a glance"}</h2><Link href={tab === "payments" ? "/admin/payments" : tab === "stock" ? "/admin/inventory" : "/admin/orders"} className="pill bg-blush text-wine">View all</Link></div>
        {tiles.length ? <ul className="grid grid-cols-3 gap-2.5">{tiles.map(([h, t, v, s]) => <li key={t}><Link href={h} className={tile}><span className="line-clamp-1 text-[11px] font-bold">{t}</span><span className="text-base font-bold text-wine">{v}</span><span className="text-[10px] text-muted">{s}</span></Link></li>)}</ul> : <p className="card p-4 text-sm text-muted">No data in this period.</p>}
        {tab === "payments" && d.refunds && <p className="card mt-2.5 p-3 text-sm">Refunds in period: <b>{taka(d.refunds.amount)}</b> ({d.refunds.count})</p>}</section>}
      {(tab === "overview" || tab === "payments") && <section className="card p-4"><div className="mb-3 flex items-center justify-between"><h2 className="!font-sans text-sm font-bold">{money ? "Revenue" : "Orders"}, last 7 days</h2>{change !== null && <span className={`text-xs font-bold ${change >= 0 ? "text-sage" : "text-red-700"}`}>{change >= 0 ? "+" : ""}{change.toFixed(1)}% <span className="font-normal text-muted">vs earlier half</span></span>}</div><Bars series={d.series} money={money} /></section>}
      {tab === "stock" ? <section><h2 className="mb-2 !font-sans text-sm font-bold">Low-stock alerts</h2><ul className="space-y-2">{d.low_stock.map((s) => <li key={s.id} className="card flex justify-between p-3 text-sm"><span><b>{s.name}</b><span className="block text-xs text-muted">{s.sku}</span></span><b className={s.available <= 0 ? "text-red-700" : "text-[#7d5c26]"}>{s.available} left</b></li>)}{!d.low_stock.length && <li className="card p-4 text-sm text-muted">All stock is above threshold.</li>}</ul></section>
        : <section><div className="mb-2 flex justify-between"><h2 className="!font-sans text-sm font-bold">Recent orders</h2><Icon name="box" className="size-4 text-muted" /></div><ul className="space-y-2">{d.recent_orders.slice(0, tab === "orders" ? 6 : 3).map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="card flex items-center gap-3 p-3"><span className="min-w-0 flex-1"><b className="text-sm">{o.order_number}</b><span className="block truncate text-xs text-muted">{o.customer_name} · {dateTime(o.created_at)}</span></span><span className="text-right"><b className="block text-sm">{taka(o.total)}</b><Status v={o.status} /></span></Link></li>)}{!d.recent_orders.length && <li className="card p-4 text-sm text-muted">No orders yet.</li>}</ul></section>}
    </div>
  );
}
