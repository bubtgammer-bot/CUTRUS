"use client";
import { useState } from "react";
import { ActionForm } from "@/components/forms";
import { saveProduct } from "@/actions/admin";

type Row = Record<string, any>;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
export function ProductEditor({ product, variants, media, collection_ids, categories, brands, collections }: { product: Row | null; variants: Row[]; media: Row[]; collection_ids: number[]; categories: Row[]; brands: Row[]; collections: Row[] }) {
  const [p, setP] = useState<Row>(product ?? { name: "", slug: "", status: "draft", tags: [], specifications: {} });
  const [vs, setVs] = useState<Row[]>(variants.length ? variants : [{ sku: "", size: "", color: "", price: "", stock: 0, is_active: true }]);
  const [ms, setMs] = useState<Row[]>(media);
  const [cols, setCols] = useState<number[]>(collection_ids);
  const [tags, setTags] = useState((p.tags ?? []).join(", "));
  const [specs, setSpecs] = useState(Object.entries(p.specifications ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n"));
  const set = (k: string, v: unknown) => setP((o) => ({ ...o, [k]: v }));
  const payload = JSON.stringify({ ...p, id: product?.id ?? null, tags: tags.split(",").map((t: string) => t.trim()).filter(Boolean),
    specifications: Object.fromEntries(specs.split("\n").filter((l) => l.includes(":")).map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()])), variants: vs, media: ms, collection_ids: cols });
  const input = (k: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="block"><span className="label">{label}</span><input className="input" value={p[k] ?? ""} onChange={(e) => set(k, e.target.value)} {...extra} /></label>;
  const area = (k: string, label: string, rows = 3) => <label className="block"><span className="label">{label}</span><textarea className="input" rows={rows} value={p[k] ?? ""} onChange={(e) => set(k, e.target.value)} /></label>;
  const choose = (k: string, label: string, list: Row[]) => <label className="block"><span className="label">{label}</span><select className="input" value={p[k] ?? ""} onChange={(e) => set(k, e.target.value ? Number(e.target.value) : null)}><option value="">None</option>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>;
  const cell = (i: number, k: string, label: string, type = "text", off = false) => <label className="block"><span className="label">{label}</span><input className="input" type={type} min={type === "number" ? 0 : undefined} disabled={off} value={vs[i][k] ?? ""} onChange={(e) => setVs(vs.map((v, j) => (j === i ? { ...v, [k]: e.target.value } : v)))} /></label>;
  const box = "card space-y-3 p-4";
  const move = (i: number) => setMs([ms[i], ...ms.filter((_, j) => j !== i)]);
  return (
    <ActionForm action={saveProduct} hidden={{ payload, existing: product?.id ?? "" }} className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <section className={box}><h2 className="text-lg">1. Essentials</h2>
          <label className="block"><span className="label">Name</span><input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value, slug: !product && p.slug === slugify(p.name) ? slugify(e.target.value) : p.slug })} /></label>
          {input("slug", "URL slug", { required: true })}{input("short_description", "Short description (shown on cards)", { maxLength: 120 })}{area("description", "Full description", 5)}
          <label className="block"><span className="label">Specifications, one “Name: value” per line</span><textarea className="input" rows={4} value={specs} onChange={(e) => setSpecs(e.target.value)} /></label></section>
        <section className={box}><h2 className="text-lg">2. Images and media</h2>
          <ul className="flex flex-wrap gap-3">{ms.map((m, i) => <li key={m.url + i} className="w-24 text-center text-xs"><img src={m.url} alt="" className="size-24 rounded-xl bg-cream object-cover" />{i === 0 ? <span>Cover</span> : <button type="button" className="underline" onClick={() => move(i)}>Make cover</button>} <button type="button" className="text-red-700 underline" onClick={() => setMs(ms.filter((_, j) => j !== i))}>Remove</button></li>)}</ul>
          <label className="block"><span className="label">Upload images (JPG, PNG, WebP, AVIF; 8 MB total per save)</span><input className="input" type="file" name="uploads" multiple accept="image/jpeg,image/png,image/webp,image/avif" /></label>
          <button type="button" className="btn-light btn-sm" onClick={() => { const u = window.prompt("Image address (https://…)"); if (u && /^(\/|https:\/\/)/.test(u)) setMs([...ms, { url: u, alt: p.name }]); }}>Add by address</button>
          {input("video_url", "Video address (https MP4, optional)")}{input("model_url", "3D model address (.glb, optional)")}</section>
        <section className={box}><h2 className="text-lg">3. Variants, pricing and stock</h2>
          {vs.map((v, i) => <fieldset key={v.id ?? "n" + i} className="grid grid-cols-2 gap-2 rounded-xl bg-ivory p-3 md:grid-cols-4">
            {cell(i, "sku", "SKU")}{cell(i, "size", "Size")}{cell(i, "color", "Colour")}{cell(i, "color_hex", "Colour code")}{cell(i, "price", "Regular price ৳", "number")}{cell(i, "sale_price", "Sale price ৳", "number")}
            {v.id ? <label className="block"><span className="label">Stock (adjust in Inventory)</span><input className="input" disabled value={`${v.stock_on_hand} on hand`} /></label> : cell(i, "stock", "Opening stock", "number")}
            {cell(i, "low_stock_threshold", "Low-stock at", "number")}
            <label className="text-xs"><input type="checkbox" checked={v.is_active !== false} onChange={(e) => setVs(vs.map((x, j) => (j === i ? { ...x, is_active: e.target.checked } : x)))} /> Sellable</label>
            {vs.length > 1 && <button type="button" className="text-left text-xs text-red-700 underline" onClick={() => setVs(vs.filter((_, j) => j !== i))}>Remove variant</button>}
          </fieldset>)}
          <button type="button" className="btn-light btn-sm" onClick={() => setVs([...vs, { sku: "", size: "", color: "", price: vs[0]?.price ?? "", stock: 0, is_active: true }])}>Add variant</button></section>
        <section className={box}><h2 className="text-lg">4. Search engines</h2>{input("seo_title", "SEO title", { maxLength: 70 })}{area("seo_description", "SEO description", 2)}</section>
      </div>
      <div className="space-y-4 xl:sticky xl:top-4 xl:h-fit">
        <section className={box}><h2 className="text-lg">Publish</h2>
          <label className="block"><span className="label">Status</span><select className="input" value={p.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
          {[["is_featured", "Featured"], ["is_new", "New arrival"], ["is_trending", "Trending"], ["is_seasonal", "Seasonal"]].map(([k, t]) => <label key={k} className="block text-sm"><input type="checkbox" checked={!!p[k]} onChange={(e) => set(k, e.target.checked)} /> {t}</label>)}
          <button className="btn w-full">Save product</button></section>
        <section className={box}><h2 className="text-lg">Organise</h2>{choose("category_id", "Category", categories)}{choose("brand_id", "Brand", brands)}
          <label className="block"><span className="label">Tags, comma separated</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} /></label>
          {collections.map((c) => <label key={c.id} className="block text-sm"><input type="checkbox" checked={cols.includes(c.id)} onChange={(e) => setCols(e.target.checked ? [...cols, c.id] : cols.filter((x) => x !== c.id))} /> {c.name}</label>)}</section>
      </div>
    </ActionForm>
  );
}
