import Link from "next/link";
import { Pager, Table, Title, Toolbar } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
import { flat, taka, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Customers" };
export default async function Customers({ searchParams }: { searchParams: Search }) {
  await requireAdmin("customers.manage");
  const p = await flat(searchParams);
  const r = await api<Paged>("admin_query", { p_view: "customers", p });
  return (<><Title title="Customer 360" /><Toolbar params={p} statuses={["registered", "guest"]} placeholder="Name, mobile or email" />
    <Table rows={r.items} cols={[{ head: "Customer", cell: (x) => <><Link href={`/admin/customers/${x.id}`} className="font-bold text-wine">{x.full_name || "Unnamed"}</Link><span className="block text-xs text-muted">{x.phone} {x.email}</span></> },
      { head: "Type", cell: (x) => (x.registered ? "Account" : "Guest") }, { head: "Segment", cell: (x) => <span className="pill bg-blush text-wine">{x.segment}</span> }, { head: "Tags", cell: (x) => x.tags.join(", ") || "—" }, { head: "Orders", cell: (x) => x.orders }, { head: "Order value", cell: (x) => taka(x.spent) }]} />
    <Pager base="/admin/customers" params={p} {...r} /></>);
}
