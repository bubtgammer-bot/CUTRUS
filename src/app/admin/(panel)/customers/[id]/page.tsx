import Link from "next/link";
import { notFound } from "next/navigation";
import { Status, Title } from "@/components/admin/ui";
import { ActionForm, Area, Field } from "@/components/forms";
import { saveCustomer } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { date, taka } from "@/lib/format";
export const metadata = { title: "Customer" };
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers.manage");
  const id = (await params).id;
  const c = /^[0-9a-f-]{36}$/i.test(id) ? await api<any>("admin_customer", { p_id: id }) : null;
  if (!c) notFound();
  const box = "card p-4 text-sm";
  return (<><Title title={c.full_name || "Customer"} sub={`${c.phone ?? ""} ${c.email ?? ""} · since ${date(c.created_at)}`}><Link href="/admin/customers" className="btn-light btn-sm">All customers</Link></Title>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={box}><h2 className="mb-2 text-lg">Orders</h2>{c.orders.map((o: any) => <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 py-1.5"><b>{o.order_number}</b><Status v={o.status} /><span>{taka(o.total)}</span></Link>)}{!c.orders.length && "None."}</section>
      <ActionForm action={saveCustomer} hidden={{ id }} className="card space-y-3 p-4"><Field label="Tags (comma separated)" name="tags" defaultValue={c.tags.join(", ")} /><Area label="Private notes" name="notes" defaultValue={c.notes} /><button className="btn">Save</button></ActionForm>
      <section className={box}><h2 className="mb-2 text-lg">Purchases</h2>{c.purchases.map((x: any) => <p key={x.product_name} className="flex justify-between py-1"><span>{x.product_name} × {x.units}</span><span>{taka(x.spent)}</span></p>)}{!c.purchases.length && "None."}</section>
      <section className={box}><h2 className="mb-2 text-lg">Support history and addresses</h2>{c.support.map((x: any) => <Link key={x.id} href={`/admin/manage/support/${x.id}`} className="flex justify-between py-1"><span>{x.subject}</span><Status v={x.status} /></Link>)}{!c.support.length && <p>No messages.</p>}{c.addresses.map((a: any, i: number) => <p key={i} className="mt-2 text-muted">{a.recipient}, {a.address_line}, {a.upazila}, {a.district}</p>)}</section>
    </div></>);
}
