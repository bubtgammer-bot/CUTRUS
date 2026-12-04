import Link from "next/link";
import { Pager, Status, Table, Tabs, Title, Toolbar } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { reviewPayment } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, flat, taka, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Payments" };
export default async function Payments({ searchParams }: { searchParams: Search }) {
  await requireAdmin("payments.manage");
  const p = await flat(searchParams); const refunds = p.view === "refunds";
  const r = await api<Paged>("admin_query", { p_view: refunds ? "refunds" : "payments", p });
  return (<><Title title="Payment Center" sub="A payment counts only after a person or the gateway validator confirms it."><Link href="/admin/manage/payment_methods" className="btn-light btn-sm">Methods and numbers</Link></Title>
    <Tabs current={refunds ? "/admin/payments?view=refunds" : "/admin/payments"} items={[["/admin/payments", "Payments"], ["/admin/payments?view=refunds", "Refunds"]]} />
    <Toolbar params={p} statuses={refunds ? [] : ["submitted", "paid", "rejected"]} placeholder="Order or reference" />
    <Table rows={r.items} cols={refunds ? [
      { head: "Order", cell: (x) => <Link href={`/admin/orders/${x.order_id}`} className="font-bold text-wine">{x.order_number}</Link> }, { head: "Amount", cell: (x) => taka(x.amount) }, { head: "Via", cell: (x) => x.method }, { head: "Reference", cell: (x) => x.reference }, { head: "Date", cell: (x) => dateTime(x.created_at) },
    ] : [
      { head: "Order", cell: (x) => <><Link href={`/admin/orders/${x.order_id}`} className="font-bold text-wine">{x.order_number}</Link><span className="block text-xs text-muted">{x.customer_name}</span></> },
      { head: "Amount", cell: (x) => <><b>{taka(x.amount)}</b><span className="block text-xs">{x.method}</span></> }, { head: "Reference", cell: (x) => <>{x.trx_ref ?? x.provider_ref ?? "—"}<span className="block text-xs text-muted">{x.sender_number}</span></> },
      { head: "Status", cell: (x) => <><Status v={x.status} /><details className="mt-1 text-xs text-muted"><summary>History</summary>{(x.history ?? []).map((h: any, i: number) => <span key={i} className="block">{h.status} · {dateTime(h.at)} {h.note}</span>)}</details></> },
      { head: "Verification", cell: (x) => x.status === "submitted" ? <ActionForm action={reviewPayment} hidden={{ payment: x.id }} confirm="Have you matched this against the real account statement?" className="flex flex-wrap justify-end gap-1"><input name="note" aria-label="Note" placeholder="Note" className="input !min-h-9 !w-32" /><button name="decision" value="approve" className="btn btn-sm">Verify</button><button name="decision" value="reject" className="btn-light btn-sm">Reject</button></ActionForm> : x.reviewed_at ? dateTime(x.reviewed_at) : "—" },
    ]} />
    <Pager base="/admin/payments" params={p} {...r} /></>);
}
