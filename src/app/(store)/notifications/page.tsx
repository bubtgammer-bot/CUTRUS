import Link from "next/link";
import { api } from "@/lib/session";
import { dateTime } from "@/lib/format";
export const metadata = { title: "Notifications" };
export default async function Notifications() {
  const f = await api<{ offers: { title: string; body: string; href: string }[]; updates: { order_number: string; message: string; created_at: string }[] }>("customer_feed");
  return <div className="wrap max-w-2xl pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Notifications</h1>
    <ul className="mt-4 space-y-3">{f.offers.map((o, i) => <li key={i}><Link href={o.href} className="card block p-4"><b>{o.title}</b><span className="block text-sm text-wine">{o.body}</span></Link></li>)}
      {f.updates.map((u, i) => <li key={"u" + i}><Link href={`/order/${u.order_number}`} className="card block p-4"><b>{u.order_number}</b><span className="block text-sm">{u.message}</span><span className="text-xs text-muted">{dateTime(u.created_at)}</span></Link></li>)}</ul>
    {!f.offers.length && !f.updates.length && <p className="card mt-4 p-6 text-center text-sm text-muted">Nothing new right now.</p>}</div>;
}
