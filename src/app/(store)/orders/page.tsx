import Link from "next/link";
import { api, cookieList, token } from "@/lib/session";
import { date, label, taka } from "@/lib/format";
import type { Order } from "@/lib/types";
export const metadata = { title: "Orders", robots: { index: false } };
type Row = { href: string; order_number: string; total: number; status: string; payment_status: string; created_at: string };
export default async function Orders() {
  let rows: Row[] = [];
  const signed = await token();
  if (signed) rows = (await api<Row[]>("my_orders")).map((o) => ({ ...o, href: `/order/${o.order_number}` }));
  else for (const ref of await cookieList("ct_orders")) { try { const o = await api<Order>("order_view", { p_ref: ref }); rows.push({ ...o, href: `/order/${ref}` }); } catch {} }
  return (
    <div className="wrap max-w-2xl pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Orders</h1><p className="mt-1 text-sm text-muted">{signed ? "Your order history." : "Orders placed on this device."}</p>
      <ul className="mt-4 space-y-3">{rows.map((o) => <li key={o.order_number}><Link href={o.href} className="card flex items-center justify-between gap-3 p-4"><span><b>{o.order_number}</b><span className="block text-xs text-muted">{date(o.created_at)}</span></span><span className="text-right"><b>{taka(o.total)}</b><span className="block text-xs text-muted">{label(o.status)} · {label(o.payment_status)}</span></span></Link></li>)}</ul>
      {!rows.length && <p className="card mt-4 p-6 text-center text-sm text-muted">No orders to show yet.</p>}
      <Link href="/track" className="btn-light mt-4 w-full">Track another order</Link></div>
  );
}
