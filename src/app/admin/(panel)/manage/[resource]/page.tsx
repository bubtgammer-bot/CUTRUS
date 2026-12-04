import Link from "next/link";
import { notFound } from "next/navigation";
import { Pager, Status, Table, Tabs, Title, Toolbar } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
import { resources } from "@/lib/resources";
import { dateTime, flat, label, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export default async function Manage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Search }) {
  const name = (await params).resource; const def = resources[name];
  if (!def) notFound();
  const me = await requireAdmin(def.perm);
  const p = await flat(searchParams);
  const [r, options] = await Promise.all([api<Paged>("admin_list", { p_resource: name, p_q: p.q ?? "", p_page: Number(p.page) || 1 }), api<Record<string, [number, string][]>>("admin_options")]);
  const siblings = Object.entries(resources).filter(([, d]) => d.group === def.group && me.permissions.includes(d.perm));
  const pk = def.pk ?? "id";
  const show = (col: string, v: any) => {
    const f = def.fields.find((x) => x.name === col);
    if (f?.from) return options[f.from]?.find((o) => o[0] === v)?.[1] ?? "—";
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (v === null || v === "") return "—";
    if (col === "status") return <Status v={v} />;
    if (col.endsWith("_at")) return dateTime(v);
    return String(v);
  };
  return (<><Title title={def.title} sub={def.blurb}>{def.create !== false && <Link href={`/admin/manage/${name}/new`} className="btn">Add new</Link>}</Title>
    {siblings.length > 1 && <Tabs current={`/admin/manage/${name}`} items={siblings.map(([k, d]) => [`/admin/manage/${k}`, d.title])} />}
    <Toolbar params={p} />
    <Table rows={r.items.map((x) => ({ ...x, id: x[pk] }))} cols={[...def.columns.map((c) => ({ head: def.fields.find((f) => f.name === c)?.label ?? label(c), cell: (x: any) => (c === def.titleKey || c === def.columns[0] ? <Link href={`/admin/manage/${name}/${x.id}`} className="font-bold text-wine">{show(c, x[c])}</Link> : show(c, x[c])) })), { head: "", cell: (x: any) => <Link href={`/admin/manage/${name}/${x.id}`} className="btn-light btn-sm">Open</Link> }]} />
    <Pager base={`/admin/manage/${name}`} params={p} {...r} /></>);
}
