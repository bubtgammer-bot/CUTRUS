import Link from "next/link";
import { Icon } from "@/components/icons";
import { Ring, TrendChart } from "./Charts";
import { Status } from "./ui";
import { dateTime, taka } from "@/lib/format";
import type { AdminMe, Dashboard } from "@/lib/types";

export const pct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : null);
export function DashboardDesktop({ d, me, range }: { d: Dashboard; me: AdminMe; range: string }) {
  const can = (p: string) => me.permissions.includes(p);
  const cards = [
    { t: "Revenue", v: d.can_see_money ? taka(d.revenue) : "Restricted", s: d.can_see_money ? `Today ${taka(d.revenue_today)}` : "Needs reports access", i: "cash", c: "from-[#5a1830] to-[#8e2f4c]" },
    { t: "Orders", v: d.orders, s: `${d.pending} pending now`, i: "box", c: "from-[#a9525f] to-[#cf7f86]" },
    { t: "Customers", v: d.customers, s: `${d.new_customers} new in period`, i: "users", c: "from-[#a07d47] to-[#cdab75]" },
    { t: "Products", v: d.products, s: `${d.inventory.low} low · ${d.inventory.out} out`, i: "bag", c: "from-[#44604f] to-[#718f7e]" },
  ];
  const paidOrders = d.by_method.reduce((a, m) => a + m.paid, 0), allOrders = d.by_method.reduce((a, m) => a + m.orders, 0);
  const actions = ([["/admin/products/new", "Add product", "plus", "products.manage"], ["/admin/payments?status=submitted", `Verify payments (${d.to_verify})`, "shield", "payments.manage"], ["/admin/orders?status=pending", `Pending orders (${d.pending})`, "box", "orders.manage"], ["/admin/manage/banners", "Edit homepage", "edit", "content.manage"], ["/admin/reports", "Reports", "chart", "reports.view"]] as const).filter((a) => can(a[3]));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {[["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["365", "1 year"]].map(([v, t]) => <Link key={v} href={`/admin?range=${v}`} aria-current={range === v ? "page" : undefined} className={`btn-sm ${range === v ? "btn" : "btn-light"}`}>{t}</Link>)}
        <form className="ml-auto flex items-center gap-2 text-xs"><input type="date" name="from" aria-label="From" defaultValue={d.from} className="input !min-h-9 !w-auto !py-1" /> to <input type="date" name="to" aria-label="To" defaultValue={d.to} className="input !min-h-9 !w-auto !py-1" /><button className="btn-light btn-sm">Apply</button></form>
      </div>
      <ul className="grid grid-cols-4 gap-4 xl:gap-6">{cards.map((c) => <li key={c.t} className={`flex items-center gap-3 rounded-2xl bg-gradient-to-br p-4 text-white shadow-lift xl:p-5 ${c.c}`}><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30"><Icon name={c.i} className="size-6" /></span><div className="min-w-0 flex-1 text-right"><p className="text-xs opacity-90">{c.t}</p><p className="truncate text-2xl font-bold xl:text-3xl">{c.v}</p><p className="truncate text-[11px] opacity-80">{c.s}</p></div></li>)}</ul>
      <div className="grid grid-cols-[250px_minmax(0,1fr)] gap-4 xl:grid-cols-[280px_minmax(0,1fr)] xl:gap-6">
        <section className="card row-span-2 p-5" aria-label="Operations">
          <div className="text-center"><span className="mx-auto grid size-20 place-items-center rounded-full border-[5px] border-blush border-t-wine bg-cream font-serif text-3xl text-burgundy">{me.name.slice(0, 1).toUpperCase()}</span><p className="mt-2 font-bold">{me.name}</p><p className="text-xs text-muted">{me.role}</p></div>
          <div className="mt-4 grid grid-cols-3 gap-1"><Ring label="Delivered" color="#587766" value={pct(d.completed, d.orders)} /><Ring label="Paid" color="#b88a45" value={d.can_see_money ? pct(paidOrders, allOrders) : null} /><Ring label="In stock" color="#7a2540" value={pct(d.inventory.skus - d.inventory.out, d.inventory.skus)} /></div>
          <h2 className="mt-5 border-t border-cream pt-4 !font-sans text-sm font-bold">Recent activity</h2>
          <ul className="mt-2 space-y-3">{d.activity.length === 0 && <li className="text-xs text-muted">No activity yet.</li>}{d.activity.map((a, i) => <li key={i} className="flex gap-3 text-xs"><Icon name="box" className="mt-0.5 size-4 shrink-0 text-wine" /><span>{a.message} <b>{a.order_number}</b><span className="block text-muted">{dateTime(a.created_at)}</span></span></li>)}</ul>
        </section>
        <section className="card min-w-0 p-5"><div className="mb-2 flex justify-between"><h2 className="!font-sans text-sm font-bold">Sales performance</h2><span className="text-xs text-muted">Average order {taka(d.aov)} · {d.completed} completed · {d.cancelled} cancelled</span></div><TrendChart series={d.series} money={d.can_see_money} /></section>
        <div className="grid min-w-0 grid-cols-2 gap-4 xl:gap-6">
          <section className="card p-5"><h2 className="mb-2 !font-sans text-sm font-bold">Payment overview</h2>
            {!d.can_see_money ? <p className="text-xs text-muted">Restricted.</p> : d.by_method.length === 0 ? <p className="text-xs text-muted">No orders in this period.</p> : <ul className="space-y-2.5">{d.by_method.map((m) => <li key={m.name} className="text-xs"><span className="flex justify-between"><b>{m.name}</b><span>{taka(m.amount)} · {m.paid}/{m.orders} paid</span></span><span className="mt-1 block h-1.5 rounded-full bg-cream"><span className="block h-full rounded-full bg-gradient-to-r from-wine to-rose" style={{ width: `${pct(m.amount, Math.max(...d.by_method.map((x) => x.amount))) ?? 0}%` }} /></span></li>)}</ul>}
            {d.refunds && <p className="mt-3 border-t border-cream pt-2 text-xs">Refunds: <b>{taka(d.refunds.amount)}</b> across {d.refunds.count}</p>}</section>
          <section className="card p-5"><h2 className="mb-2 !font-sans text-sm font-bold">Quick actions</h2><ul className="space-y-1.5">{actions.map(([h, t, i]) => <li key={h}><Link href={h} className="flex items-center gap-3 rounded-xl bg-ivory px-3 py-2 text-xs font-semibold hover:bg-blush/60"><Icon name={i} className="size-4 text-wine" />{t}<Icon name="arrow" className="ml-auto size-4" /></Link></li>)}</ul>
            <p className="mt-3 text-[11px] text-muted">Inventory: {d.inventory.units} units on hand, {d.inventory.reserved} reserved.</p></section>
        </div>
      </div>
      <section><h2 className="mb-3 !font-sans text-sm font-bold">Best-selling products <span className="font-normal text-muted">all time</span></h2>
        {d.top_products.length === 0 ? <p className="card p-5 text-sm text-muted">Sales will appear here after the first order.</p> : <ul className="no-bar flex gap-4 overflow-x-auto pb-2">{d.top_products.map((p) => <li key={p.name} className="card w-60 shrink-0 p-4"><div className="flex gap-3">{p.image && <img src={p.image} alt="" className="size-14 rounded-xl bg-cream object-cover" />}<p className="text-sm font-bold">{p.name}</p></div><p className="mt-2 text-sm font-semibold text-wine">{taka(p.sales)}</p><span className="pill mt-1 bg-blush text-wine">{p.units} units</span></li>)}</ul>}</section>
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr] xl:gap-6">
        <section className="card p-5"><div className="mb-2 flex justify-between"><h2 className="!font-sans text-sm font-bold">Recent orders</h2><Link href="/admin/orders" className="text-xs text-wine">View all</Link></div>
          <ul className="divide-y divide-cream">{d.recent_orders.length === 0 && <li className="py-3 text-sm text-muted">No orders yet.</li>}{d.recent_orders.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-2.5 text-sm"><span className="flex-1"><b>{o.order_number}</b><span className="block text-xs text-muted">{o.customer_name} · {dateTime(o.created_at)}</span></span><Status v={o.status} /><Status v={o.payment_status} /><b className="w-20 text-right">{taka(o.total)}</b></Link></li>)}</ul></section>
        <section className="card p-5"><div className="mb-2 flex justify-between"><h2 className="!font-sans text-sm font-bold">Low-stock alerts</h2><Link href="/admin/inventory?status=low" className="text-xs text-wine">Inventory</Link></div>
          <ul className="space-y-2">{d.low_stock.length === 0 && <li className="text-sm text-muted">All stock is above threshold.</li>}{d.low_stock.map((s) => <li key={s.id} className="flex items-center gap-3 text-sm"><span className={`grid size-10 place-items-center rounded-xl text-sm font-bold text-white ${s.available <= 0 ? "bg-red-700" : "bg-champagne"}`}>{s.available}</span><span><b>{s.name}</b><span className="block text-xs text-muted">{s.sku}</span></span></li>)}</ul></section>
      </div>
    </div>
  );
}
