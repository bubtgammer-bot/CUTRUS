import { Pager, Table, Title, Toolbar } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, flat, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Audit log" };
export default async function Audit({ searchParams }: { searchParams: Search }) {
  await requireAdmin("audit.view");
  const p = await flat(searchParams); const r = await api<Paged>("admin_query", { p_view: "audit", p });
  return <><Title title="Audit log" /><Toolbar params={p} placeholder="Action, person or record" /><Table rows={r.items} cols={[{ head: "When", cell: (x) => dateTime(x.created_at) }, { head: "Who", cell: (x) => x.actor_email ?? "System" }, { head: "Action", cell: (x) => <b>{x.action}</b> }, { head: "Record", cell: (x) => <span className="text-xs">{x.entity} {x.entity_id}</span> }, { head: "Detail", cell: (x) => <code className="break-all text-[11px]">{JSON.stringify(x.detail).slice(0, 160)}</code> }]} /><Pager base="/admin/audit" params={p} {...r} /></>;
}
