import Link from "next/link";
import { Icon } from "@/components/icons";
import { Empty, ProductGrid } from "./ProductCard";
import { api, cookieList } from "@/lib/session";
import { label, qs } from "@/lib/format";
import type { Card, Category, Paged } from "@/lib/types";

type Facets = { categories: Category[]; brands: { name: string; slug: string }[]; sizes: string[]; colors: string[]; tags: string[] };
const SORTS: [string, string][] = [["", "Newest"], ["popular", "Most popular"], ["rating", "Top rated"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"]];

export async function Catalog({ base, params, fixed = {}, title, intro }: { base: string; params: Record<string, string | undefined>; fixed?: Record<string, string>; title?: string; intro?: string }) {
  const num = (v?: string) => (v && /^\d{1,7}$/.test(v) ? v : undefined);
  const clean = { ...params, min: num(params.min), max: num(params.max), page: num(params.page) };
  const [res, f, wish] = await Promise.all([api<Paged<Card>>("catalog_search", { p: { ...clean, ...fixed, per: 12 } }), api<Facets>("catalog_facets"), cookieList("ct_wish")]);
  const cat = f.categories.find((c) => c.slug === params.category);
  const heading = title ?? cat?.name ?? (params.q ? `Results for “${params.q}”` : params.sale ? "Offers" : params.flag ? ({ new: "New Arrivals", best: "Best Sellers", trending: "Trending", featured: "Featured", seasonal: "Seasonal Edit" }[params.flag] ?? "Shop") : "All products");
  const pages = Math.max(1, Math.ceil(res.total / res.per));
  const select = (name: string, text: string, options: [string, string][]) => <label className="block"><span className="label">{text}</span><select className="input" name={name} defaultValue={params[name] ?? ""}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const any = (list: string[]): [string, string][] => [["", "Any"], ...list.map((x): [string, string] => [x, x])];
  const children = f.categories.filter((c) => c.parent_id === (cat?.id ?? null));
  const filters = (
          <form action={base} className="space-y-3">
            <label className="block"><span className="label">Search</span><input className="input" name="q" defaultValue={params.q} /></label>
            {!fixed.collection && select("category", "Category", [["", "All"], ...f.categories.map((c): [string, string] => [c.slug, (c.parent_id ? "— " : "") + c.name])])}
            {select("brand", "Brand", [["", "Any"], ...f.brands.map((b): [string, string] => [b.slug, b.name])])}
            {f.sizes.length > 0 && select("size", "Size", any(f.sizes))}
            {f.colors.length > 0 && select("color", "Colour", any(f.colors))}
            {f.tags.length > 0 && select("tag", "Tag", any(f.tags))}
            <div className="grid grid-cols-2 gap-2"><label><span className="label">Min ৳</span><input className="input" name="min" inputMode="numeric" defaultValue={params.min} /></label><label><span className="label">Max ৳</span><input className="input" name="max" inputMode="numeric" defaultValue={params.max} /></label></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={params.stock === "1"} /> In stock only</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sale" value="1" defaultChecked={params.sale === "1"} /> On sale</label>
            {select("sort", "Sort by", SORTS)}
            {params.flag && <input type="hidden" name="flag" value={params.flag} />}
            <div className="flex gap-2"><button className="btn flex-1">Apply</button><Link href={base} className="btn-light">Clear</Link></div>
          </form>
  );
  return (
    <div className="wrap pt-2 lg:pt-8">
      <h1 className="text-2xl sm:text-4xl">{heading}</h1>
      <p className="mt-1 text-sm text-muted">{intro || cat?.description} <span>{res.total} product{res.total === 1 ? "" : "s"}</span></p>
      {!fixed.collection && children.length > 0 && <nav aria-label="Subcategories" className="no-bar mt-3 flex gap-2 overflow-x-auto">{children.map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`} className="btn-light btn-sm whitespace-nowrap">{c.name}</Link>)}</nav>}
      <div className="mt-4 grid gap-6 lg:grid-cols-[250px_1fr]">
        <div>
          <details open={params.filters === "1"} className="card h-fit p-4 lg:hidden"><summary className="flex cursor-pointer items-center gap-2 text-sm font-bold"><Icon name="filter" className="size-4" /> Filter and sort</summary><div className="mt-3">{filters}</div></details>
          <aside aria-label="Filters" className="card hidden p-4 lg:block">{filters}</aside>
        </div>
        <div>
          {res.items.length ? <ProductGrid items={res.items} saved={wish} /> : <Empty title="Nothing matches yet" text="Try removing a filter or searching for something else." />}
          {pages > 1 && <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
            {res.page > 1 && <Link className="btn-light btn-sm" href={base + qs(clean, { page: res.page - 1 })}>Previous</Link>}
            <span className="text-sm text-muted">{label("page")} {res.page} of {pages}</span>
            {res.page < pages && <Link className="btn-light btn-sm" href={base + qs(clean, { page: res.page + 1 })}>Next</Link>}
          </nav>}
        </div>
      </div>
    </div>
  );
}
