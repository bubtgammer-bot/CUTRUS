import { Table, Tabs, Title } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
import { flat, label, qs, type Search } from "@/lib/format";
export const metadata = { title: "Reports" };
const KINDS = ["sales", "revenue", "orders", "products", "inventory", "customers", "payments", "coupons"];
export default async function Reports({ searchParams }: { searchParams: Search }) {
  await requireAdmin("reports.view");
  const p = await flat(searchParams);
  const kind = KINDS.includes(p.kind ?? "") ? p.kind! : "sales";
  const iso = (v: string | undefined, d: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : d);
  const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  const from = iso(p.from, today.slice(0, 8) + "01"), to = iso(p.to, today);
  const rows = await api<Record<string, unknown>[]>("admin_report", { p_kind: kind, p_from: from, p_to: to });
  return (<><Title title="Analytics and reports" sub="Calculated from your records, Asia/Dhaka dates."><a className="btn-light btn-sm" href={"/admin/reports/export" + qs({ kind, from, to }, {})}>Export CSV</a></Title>
    <Tabs current={"/admin/reports" + qs({ kind, from, to }, {})} items={KINDS.map((k) => ["/admin/reports" + qs({ kind: k, from, to }, {}), label(k)])} />
    <form className="mb-3 flex flex-wrap gap-2"><input type="hidden" name="kind" value={kind} /><input type="date" name="from" defaultValue={from} aria-label="From" className="input !w-auto" /><input type="date" name="to" defaultValue={to} aria-label="To" className="input !w-auto" /><button className="btn">Run</button></form>
    <Table rows={rows.slice(0, 200)} empty="No records in this range." cols={Object.keys(rows[0] ?? {}).map((k) => ({ head: label(k), cell: (r: any) => String(r[k] ?? "—") }))} />
    {rows.length > 200 && <p className="mt-2 text-xs text-muted">Showing 200 of {rows.length}. Export for the rest.</p>}</>);
}
