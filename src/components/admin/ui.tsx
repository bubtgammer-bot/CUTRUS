import Link from "next/link";
import { label, qs } from "@/lib/format";
const TONE: Record<string, string> = { paid: "bg-sage/15 text-sage", delivered: "bg-sage/15 text-sage", approved: "bg-sage/15 text-sage", active: "bg-sage/15 text-sage", completed: "bg-sage/15 text-sage", replied: "bg-sage/15 text-sage",
  pending: "bg-champagne/20 text-[#7d5c26]", submitted: "bg-champagne/25 text-[#7d5c26]", open: "bg-champagne/25 text-[#7d5c26]", new: "bg-champagne/25 text-[#7d5c26]", draft: "bg-beige", cancelled: "bg-red-100 text-red-800", rejected: "bg-red-100 text-red-800", returned: "bg-red-100 text-red-800" };
export const Status = ({ v }: { v: string }) => <span className={`pill whitespace-nowrap ${TONE[v] ?? "bg-blush text-wine"}`}>{label(v)}</span>;
export function Title({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl">{title}</h1>{sub && <p className="text-sm text-muted">{sub}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></div>;
}
export function Toolbar({ params, statuses = [], placeholder = "Search…" }: { params: Record<string, string | undefined>; statuses?: string[]; placeholder?: string }) {
  return <form className="mb-3 flex flex-wrap gap-2"><input name="q" defaultValue={params.q} placeholder={placeholder} aria-label="Search" className="input max-w-xs" />{statuses.length > 0 && <select name="status" aria-label="Filter" defaultValue={params.status ?? ""} className="input !w-auto"><option value="">All</option>{statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>}<button className="btn">Filter</button></form>;
}
export type Col = { head: string; cell: (r: any) => React.ReactNode };
/** A table on wide screens, stacked cards on phones. */
export function Table({ rows, cols, empty = "Nothing here yet." }: { rows: any[]; cols: Col[]; empty?: string }) {
  if (!rows.length) return <p className="card p-8 text-center text-sm text-muted">{empty}</p>;
  return (
    <>
      <div className="card hidden overflow-x-auto md:block"><table className="w-full text-sm"><thead><tr className="border-b border-cream text-left text-xs text-muted">{cols.map((c) => <th key={c.head} className="px-4 py-3 font-semibold">{c.head}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={r.id ?? r.key ?? r.code ?? i} className="border-b border-cream/70 align-top last:border-0 hover:bg-ivory">{cols.map((c) => <td key={c.head} className="px-4 py-3">{c.cell(r)}</td>)}</tr>)}</tbody></table></div>
      <ul className="space-y-2.5 md:hidden">{rows.map((r, i) => <li key={r.id ?? r.key ?? r.code ?? i} className="card p-3 text-sm">{cols.map((c) => <div key={c.head} className="flex justify-between gap-3 py-1"><span className="text-xs text-muted">{c.head}</span><span className="min-w-0 break-words text-right">{c.cell(r)}</span></div>)}</li>)}</ul>
    </>
  );
}
export function Pager({ base, params, total, page, per }: { base: string; params: Record<string, string | undefined>; total: number; page: number; per: number }) {
  const pages = Math.max(1, Math.ceil(total / per));
  return <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm text-muted"><span>{total} record{total === 1 ? "" : "s"}</span><span className="flex items-center gap-2">{page > 1 && <Link className="btn-light btn-sm" href={base + qs(params, { page: page - 1 })}>Previous</Link>}{page} / {pages}{page < pages && <Link className="btn-light btn-sm" href={base + qs(params, { page: page + 1 })}>Next</Link>}</span></nav>;
}
export function Tabs({ items, current }: { items: [string, string][]; current: string }) {
  return <nav className="no-bar mb-4 flex gap-1 overflow-x-auto rounded-xl bg-[#e9e3e1] p-1">{items.map(([h, t]) => <Link key={h} href={h} aria-current={h === current ? "page" : undefined} className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-center text-xs font-semibold ${h === current ? "bg-charcoal text-white" : ""}`}>{t}</Link>)}</nav>;
}
