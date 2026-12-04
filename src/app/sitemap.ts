import type { MetadataRoute } from "next";
import { rpc } from "@/lib/supabase";
import type { Card, Paged } from "@/lib/types";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const out = ["", "/shop", "/categories", "/contact"].map((p) => ({ url: s + p }));
  for (let page = 1; page <= 100; page++) { const r = await rpc<Paged<Card>>("catalog_search", { p: { per: 48, page } }); out.push(...r.items.map((i) => ({ url: `${s}/products/${i.slug}` }))); if (page * r.per >= r.total) break; }
  return out;
}
