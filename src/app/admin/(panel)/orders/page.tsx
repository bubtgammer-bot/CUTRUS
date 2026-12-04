import Link from "next/link";
import { Pager, Status, Table, Tabs, Title, Toolbar } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { resolveRequest } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, flat, taka, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Orders" };
export default async function Orders({ searchParams }: { searchParams: Search }) {
  await requireAdmin("orders.manage");
  const p = await flat(searchParams); const requests = p.view === "requests";
  const r = await api<Paged>("admin_query", { p_view: requests ? "requests" : "orders", p });
  return (<><Title title="Order Command Center" />
    <Tabs current={requests ? "/admin/orders?view=requests" : "/admin/orders"} items={[["/admin/orders", "All orders"], ["/admin/orders?view=requests", "Cancellations & returns"]]} />
    <Toolbar params={p} statuses={requests ? ["open", "approved", "completed", "rejected"] : ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"]} placeholder="Order, name or mobile" />
    <Table rows={r.items} cols={requests ? [
      { head: "Order", cell: (x) => <Link className="font-bold text-wine" href={`/admin/orders/${x.order_id}`}>{x.order_number}</Link> }, { head: "Type", cell: (x) => x.kind }, { head: "Reason", cell: (x) => x.reason }, { head: "Status", cell: (x) => <Status v={x.status} /> },
      { head: "Action", cell: (x) => ["open", "approved"].includes(x.status) ? <ActionForm action={resolveRequest} hidden={{ request: String(x.id) }} className="flex flex-wrap justify-end gap-1"><input name="resolution" aria-label="Resolution note" placeholder="Note" className="input !min-h-9 !w-36" />{x.kind === "return" && x.status === "approved" ? <><label className="text-xs"><input type="checkbox" name="restock" defaultChecked /> restock</label><button name="action" value="complete" className="btn btn-sm">Goods received</button></> : <button name="action" value="approve" className="btn btn-sm">Approve</button>}<button name="action" value="reject" className="btn-light btn-sm">Reject</button></ActionForm> : x.resolution || "—" },
    ] : [
      { head: "Order", cell: (x) => <Link className="font-bold text-wine" href={`/admin/orders/${x.id}`}>{x.order_number}</Link> }, { head: "Customer", cell: (x) => <>{x.customer_name}<span className="block text-xs text-muted">{x.phone} · {x.district_name}</span></> },
      { head: "Status", cell: (x) => <Status v={x.status} /> }, { head: "Payment", cell: (x) => <><Status v={x.payment_status} /> <span className="text-xs text-muted">{x.payment_method}</span></> }, { head: "Total", cell: (x) => <b>{taka(x.total)}</b> }, { head: "Placed", cell: (x) => dateTime(x.created_at) },
    ]} />
    <Pager base="/admin/orders" params={p} {...r} /></>);
}
