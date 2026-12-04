import Link from "next/link";
import { Icon } from "@/components/icons";
import { api } from "@/lib/session";
import type { Category } from "@/lib/types";
export const metadata = { title: "Categories" };
export default async function Categories() {
  const { categories } = await api<{ categories: Category[] }>("catalog_facets");
  return (
    <div className="wrap pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Categories</h1>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{categories.filter((c) => !c.parent_id).map((c) => (
        <li key={c.id} className="card p-4">
          <Link href={`/shop?category=${c.slug}`} className="block text-center"><span className="mx-auto grid size-24 place-items-center rounded-full bg-[#f9e9e2]">{c.image_url && <img src={c.image_url} alt="" className="size-16 object-contain" />}</span><h2 className="mt-3 text-lg">{c.name}</h2><p className="text-xs text-muted">{c.description}</p></Link>
          {categories.filter((x) => x.parent_id === c.id).map((x) => <Link key={x.id} href={`/shop?category=${x.slug}`} className="mt-2 flex items-center justify-between text-sm">{x.name}<Icon name="right" className="size-4" /></Link>)}
        </li>))}</ul>
    </div>
  );
}
