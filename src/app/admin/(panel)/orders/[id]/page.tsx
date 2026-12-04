import Link from "next/link";
import { notFound } from "next/navigation";
import { Status, Title } from "@/components/admin/ui";
import { ActionForm, Area, Field } from "@/components/forms";
import { OrderSummary } from "@/components/store/OrderSummary";
import { orderNote, orderStatus, recordCod, recordRefund, resolveRequest, reviewPayment } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, label, taka } from "@/lib/format";
import type { Order } from "@/lib/types";
export const metadata = { title: "Order" };
const NEXT: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["processing", "cancelled"], processing: ["shipped", "cancelled"], shipped: ["delivered", "returned"], delivered: ["returned"] };
export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin("orders.manage");
  const id = (await params).id;
  const o = /^[0-9a-f-]{36}$/i.test(id) ? await api<Order | null>("admin_order", { p_id: id }) : null;
  if (!o) notFound();
  const money = me.permissions.includes("payments.manage");
  const next = NEXT[o.status] ?? [];
  const paid = o.payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amount, 0) - o.refunds.reduce((a, r) => a + r.amount, 0);
  return (<>
    <Title title={`Order ${o.order_number}`} sub={`${o.customer_orders} order(s) from this customer`}><Link href="/admin/orders" className="btn-light btn-sm">All orders</Link><Link href={`/admin/orders/${id}/invoice`} className="btn-light btn-sm">Invoice</Link></Title>
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="min-w-0"><OrderSummary o={o} />
        <section className="card mt-4 p-4"><h2 className="mb-2 text-lg">Full history and internal notes</h2><ul className="space-y-1.5 text-sm">{o.events.map((e, i) => <li key={i} className="flex justify-between gap-3"><span>{!e.is_public && <span className="pill mr-2 bg-beige">Internal</span>}{e.message}</span><span className="text-xs text-muted">{dateTime(e.created_at)}</span></li>)}</ul>
          <ActionForm action={orderNote} hidden={{ order: id }} className="mt-3 space-y-2"><Area label="Add a note" name="message" required rows={2} /><label className="mr-3 text-xs"><input type="checkbox" name="public" /> Visible to customer</label><button className="btn btn-sm">Add note</button></ActionForm></section>
      </div>
      <div className="space-y-4">
        {o.requests.some((q) => ["open", "approved"].includes(q.status)) && <section className="card border-2 border-champagne p-4"><h2 className="mb-2 text-lg">Customer requests</h2>
          {o.requests.filter((q) => ["open", "approved"].includes(q.status)).map((q) => <div key={q.id} className="mb-2 text-sm"><p className="flex justify-between"><b>{label(q.kind)}</b><Status v={q.status} /></p><p className="text-muted">{q.reason}</p>
            <ActionForm action={resolveRequest} hidden={{ request: String(q.id) }} className="mt-2 space-y-2"><input name="resolution" aria-label="Reply to customer" placeholder="Reply or resolution note" className="input" />
              {q.status === "approved" && q.kind === "return" && <label className="block text-xs"><input type="checkbox" name="restock" defaultChecked /> Restock returned items</label>}
              <div className="flex gap-2">{q.status === "open" ? <button name="action" value="approve" className="btn btn-sm">Approve request</button> : <button name="action" value="complete" className="btn btn-sm">Goods received, complete return</button>}<button name="action" value="reject" className="btn-light btn-sm">Decline</button></div></ActionForm></div>)}</section>}
        <section className="card p-4"><h2 className="text-lg">Fulfilment</h2><p className="mb-3 flex gap-2"><Status v={o.status} /><Status v={o.payment_status} /></p>
          {next.length ? <ActionForm action={orderStatus} hidden={{ order: id }} className="space-y-3"><label className="block"><span className="label">Move to</span><select name="status" className="input">{next.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label><div className="grid grid-cols-2 gap-2"><Field label="Courier" name="courier" defaultValue={o.courier} /><Field label="Tracking code" name="tracking" defaultValue={o.tracking_code} /></div><Field label="Internal note" name="note" /><label className="block text-xs"><input type="checkbox" name="restock" defaultChecked /> Restock items if returned</label><button className="btn w-full">Update status</button></ActionForm> : <p className="text-sm text-muted">This order is closed.</p>}</section>
        <section className="card p-4"><h2 className="mb-2 text-lg">Payments</h2>
          {o.payments.length === 0 && <p className="text-sm text-muted">Nothing recorded. {o.method.name}.</p>}
          {o.payments.map((p) => <div key={p.id} className="mb-3 rounded-xl bg-ivory p-3 text-sm"><p className="flex justify-between"><b>{taka(p.amount)} · {p.method}</b><Status v={p.status} /></p><p className="text-xs text-muted">Ref {p.trx_ref ?? "—"} · From {p.sender_number ?? "—"}</p>{p.review_note && <p className="text-xs">{p.review_note}</p>}
            {money && p.status === "submitted" && <ActionForm action={reviewPayment} hidden={{ payment: p.id }} confirm="Have you matched this against the real account statement?" className="mt-2 space-y-2"><input name="note" aria-label="Note" placeholder="Note (required to reject)" className="input" /><div className="flex gap-2"><button name="decision" value="approve" className="btn btn-sm">Verify as received</button><button name="decision" value="reject" className="btn-light btn-sm">Reject</button></div></ActionForm>}</div>)}
          {money && o.method.kind === "cod" && o.status === "delivered" && o.payment_status === "unpaid" && <ActionForm action={recordCod} hidden={{ order: id }} className="space-y-2"><Field label="Collection reference" name="reference" /><button className="btn w-full">Record cash collected</button></ActionForm>}
          {money && paid > 0 && <details className="mt-3"><summary className="cursor-pointer text-sm font-bold text-wine">Record a refund</summary><p className="text-xs text-muted">Send the money first. This records it; it does not transfer funds.</p><ActionForm action={recordRefund} hidden={{ order: id }} confirm="Record this refund?" className="mt-2 space-y-2"><Field label={`Amount (max ${taka(paid)})`} name="amount" type="number" min={1} max={paid} required /><Field label="Sent via" name="method" required /><Field label="Transaction reference" name="reference" required /><Field label="Reason" name="reason" /><button className="btn w-full">Record refund</button></ActionForm></details>}
        </section>
      </div>
    </div>
  </>);
}
