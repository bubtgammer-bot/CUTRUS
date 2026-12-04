import Link from "next/link";
import { Pager, Status, Table, Tabs, Title, Toolbar } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { adjustStock } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, flat, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Inventory" };
export default async function Inventory({ searchParams }: { searchParams: Search }) {
  const me = await requireAdmin("inventory.manage");
  const p = await flat(searchParams); const history = p.view === "history";
  const r = await api<Paged>("admin_query", { p_view: history ? "movements" : "inventory", p });
  return (<><Title title="Inventory Intelligence">{me.permissions.includes("reports.view") && <Link href="/admin/reports/export?kind=inventory" prefetch={false} className="btn-light btn-sm">Export CSV</Link>}</Title>
    <Tabs current={history ? "/admin/inventory?view=history" : "/admin/inventory"} items={[["/admin/inventory", "Stock"], ["/admin/inventory?view=history", "Movement history"]]} />
    <Toolbar params={p} statuses={history ? ["initial", "adjustment", "reserve", "release", "sale", "restock"] : ["low", "out"]} placeholder="Product or SKU" />
    <Table rows={r.items} cols={history ? [
      { head: "When", cell: (x) => dateTime(x.created_at) }, { head: "Item", cell: (x) => <>{x.name}<span className="block text-xs text-muted">{x.sku}</span></> }, { head: "Type", cell: (x) => <Status v={x.kind} /> }, { head: "On hand", cell: (x) => (x.on_hand_delta > 0 ? "+" : "") + x.on_hand_delta }, { head: "Reserved", cell: (x) => (x.reserved_delta > 0 ? "+" : "") + x.reserved_delta }, { head: "Reason", cell: (x) => <>{x.reason}<span className="block text-xs text-muted">{x.actor}</span></> },
    ] : [
      { head: "Item", cell: (x) => <><b>{x.name}</b><span className="block text-xs text-muted">{x.sku} {x.label}</span></> }, { head: "On hand", cell: (x) => x.stock_on_hand }, { head: "Reserved", cell: (x) => x.stock_reserved },
      { head: "Available", cell: (x) => <b className={x.available <= 0 ? "text-red-700" : x.available <= x.low_stock_threshold ? "text-[#7d5c26]" : ""}>{x.available}{x.available <= 0 ? " · out" : x.available <= x.low_stock_threshold ? " · low" : ""}</b> },
      { head: "Adjust", cell: (x) => <ActionForm action={adjustStock} hidden={{ variant: x.id }} className="flex flex-wrap justify-end gap-1"><input name="delta" type="number" required aria-label="Change in units" placeholder="±" className="input !min-h-9 !w-20" /><input name="reason" required aria-label="Reason" placeholder="Reason" className="input !min-h-9 !w-36" /><button className="btn btn-sm">Apply</button></ActionForm> },
    ]} />
    <Pager base="/admin/inventory" params={p} {...r} /></>);
}
