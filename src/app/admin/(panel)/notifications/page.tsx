import Link from "next/link";
import { Pager, Title, Toolbar } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { markRead } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { dateTime, flat, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Notifications" };
export default async function Alerts({ searchParams }: { searchParams: Search }) {
  await requireAdmin("dashboard.view");
  const p = await flat(searchParams); const r = await api<Paged>("admin_query", { p_view: "notifications", p });
  return <><Title title="Notifications"><ActionForm action={markRead}><button className="btn-light btn-sm">Mark all read</button></ActionForm></Title><Toolbar params={p} statuses={["unread"]} />
    <ul className="space-y-2">{r.items.map((n) => <li key={n.id} className={`card flex items-center gap-3 p-3 text-sm ${n.is_read ? "opacity-60" : ""}`}><Link href={n.href || "/admin"} className="min-w-0 flex-1"><b>{n.title}</b><span className="block text-xs text-muted">{n.body} · {dateTime(n.created_at)}</span></Link>{!n.is_read && <ActionForm action={markRead} hidden={{ id: String(n.id) }}><button className="btn-light btn-sm">Read</button></ActionForm>}</li>)}{!r.items.length && <li className="card p-6 text-center text-muted">No notifications.</li>}</ul>
    <Pager base="/admin/notifications" params={p} {...r} /></>;
}
