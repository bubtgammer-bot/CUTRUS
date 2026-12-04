import { Empty, ProductGrid } from "@/components/store/ProductCard";
import { api, cookieList, token } from "@/lib/session";
import type { Card } from "@/lib/types";
export const metadata = { title: "Wishlist" };
export default async function Wishlist() {
  const signed = await token(); const slugs = await cookieList("ct_wish");
  const items = signed ? (await api<{ wishlist: Card[] }>("account_get")).wishlist : slugs.length ? await api<Card[]>("products_by_slugs", { p_slugs: slugs }) : [];
  return <div className="wrap pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Wishlist</h1>{!signed && <p className="mt-1 text-sm text-muted">Saved on this device. Sign in to keep a wishlist on your account.</p>}
    {items.length ? <div className="mt-4"><ProductGrid items={items} saved={items.flatMap((i) => [i.id, i.slug])} /></div> : <Empty title="No favourites yet" text="Tap the heart on any product to save it." />}</div>;
}
