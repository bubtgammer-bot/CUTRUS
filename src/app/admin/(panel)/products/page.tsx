import Link from "next/link";
import { Pager, Status, Table, Title, Toolbar } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { bulkProducts } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { flat, taka, type Search } from "@/lib/format";
import type { Paged } from "@/lib/types";
export const metadata = { title: "Product Studio" };
export default async function Products({ searchParams }: { searchParams: Search }) {
  await requireAdmin("products.manage");
  const p = await flat(searchParams);
  const r = await api<Paged>("admin_query", { p_view: "products", p });
  return (<><Title title="Product Studio" sub="Create, organise and publish"><Link href="/admin/products/new" className="btn">New product</Link></Title>
    <Toolbar params={p} statuses={["active", "draft", "archived"]} placeholder="Name or SKU" />
    <ActionForm action={bulkProducts} confirm="Apply this to every selected product?">
      <div className="mb-3 flex gap-2"><select name="action" aria-label="Bulk action" className="input !w-auto"><option value="active">Publish</option><option value="draft">Move to draft</option><option value="archived">Archive</option><option value="feature">Feature</option><option value="unfeature">Unfeature</option><option value="delete">Delete</option></select><button className="btn-light">Apply to selected</button></div>
      <Table rows={r.items} empty="No products yet. Create your first one." cols={[
        { head: "Select", cell: (x) => <input type="checkbox" name="ids" value={x.id} aria-label={`Select ${x.name}`} className="size-4" /> },
        { head: "Product", cell: (x) => <Link href={`/admin/products/${x.id}`} className="flex items-center gap-3">{x.image ? <img src={x.image} alt="" className="size-11 rounded-lg bg-cream object-cover" /> : <span className="size-11 rounded-lg bg-cream" />}<span><b className="text-wine">{x.name}</b><span className="block text-xs text-muted">{x.category ?? "Uncategorised"}{x.is_featured && " · Featured"}</span></span></Link> },
        { head: "Status", cell: (x) => <Status v={x.status} /> }, { head: "Variants", cell: (x) => x.variants }, { head: "Available", cell: (x) => x.available }, { head: "From", cell: (x) => taka(x.price) },
      ]} />
    </ActionForm>
    <Pager base="/admin/products" params={p} {...r} /></>);
}
