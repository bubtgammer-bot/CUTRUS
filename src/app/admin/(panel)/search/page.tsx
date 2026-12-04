import Link from "next/link";
import { Title } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
import { flat, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Search" };
export default async function AdminSearch({ searchParams }: { searchParams: Search }) {
  const me = await requireAdmin();
  const q = (await flat(searchParams)).q?.trim() ?? "";
  const areas = ([["orders", "orders.manage", "order_number"], ["products", "products.manage", "name"], ["customers", "customers.manage", "full_name"]] as const).filter((a) => me.permissions.includes(a[1]));
  const found = q ? await Promise.all(areas.map(async ([v, , k]) => ({ v, k, r: await api<Paged>("admin_query", { p_view: v, p: { q } }) }))) : [];
  return <><Title title="Search" /><form className="mb-4 flex gap-2"><input className="input max-w-md" name="q" defaultValue={q} aria-label="Search" autoFocus /><button className="btn">Search</button></form>
    <div className="grid gap-4 lg:grid-cols-3">{found.map(({ v, k, r }) => <section key={v} className="card p-4"><h2 className="text-lg capitalize">{v} ({r.total})</h2>{r.items.slice(0, 8).map((x) => <Link key={x.id} href={`/admin/${v}/${x.id}`} className="block py-1 text-sm text-wine">{x[k]}</Link>)}</section>)}</div></>;
}
