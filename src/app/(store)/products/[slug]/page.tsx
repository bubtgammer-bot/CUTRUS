import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Area, Field } from "@/components/forms";
import { Gallery } from "@/components/store/Gallery";
import { BuyBox } from "@/components/store/BuyBox";
import { ProductGrid, Stars } from "@/components/store/ProductCard";
import { RecentlySeen } from "@/components/store/RecentlySeen";
import { Showcase } from "@/components/three/Showcase";
import { submitReview, toggleWish } from "@/actions/shop";
import { api, cookieList, token } from "@/lib/session";
import { date } from "@/lib/format";
import type { Card, Product } from "@/lib/types";

type P = { params: Promise<{ slug: string }> };
const load = async (p: P["params"]) => api<Product | null>("product_detail", { p_slug: (await p).slug });
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await load(params);
  return p ? { title: p.seo_title || p.name, description: p.seo_description || p.short_description, openGraph: p.image ? { images: [p.image] } : undefined } : {};
}
export default async function ProductPage({ params }: P) {
  const p = await load(params);
  if (!p) notFound();
  const signed = await token();
  const [wish, seen] = await Promise.all([signed ? api<{ wishlist: Card[] }>("account_get").then((a) => a.wishlist.map((w) => w.id)) : cookieList("ct_wish"), cookieList("ct_recent")]);
  const others = seen.filter((s) => s !== p.slug);
  const recent = others.length ? await api<Card[]>("products_by_slugs", { p_slugs: others }) : [];
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short_description, image: p.media.map((m) => m.url), sku: p.variants[0]?.sku,
    offers: { "@type": "Offer", priceCurrency: "BDT", price: p.price, availability: `https://schema.org/${p.available > 0 ? "InStock" : "OutOfStock"}` },
    ...(p.review_count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.review_count } } : {}) };
  return (
    <div className="wrap pt-2 lg:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted"><Link href="/">Home</Link> / {p.category_slug && <><Link href={`/shop?category=${p.category_slug}`}>{p.category}</Link> / </>}<span>{p.name}</span></nav>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <Gallery media={p.media} name={p.name} video={p.video_url} />
        <div>
          {p.brand && <p className="text-xs font-semibold uppercase tracking-widest text-rose">{p.brand}</p>}
          <h1 className="mt-1 text-2xl sm:text-4xl">{p.name}</h1>
          {p.review_count > 0 && <a href="#reviews" className="mt-1 inline-block text-sm"><Stars value={p.rating} count={p.review_count} /></a>}
          <p className="mt-2 text-sm leading-6 text-muted">{p.short_description}</p>
          <BuyBox variants={p.variants} />
          <ActionForm action={toggleWish} hidden={{ product: p.id, slug: p.slug }} className="mt-3"><button className="text-sm font-semibold text-wine underline">{wish.includes(p.id) || wish.includes(p.slug) ? "Remove from wishlist" : "Save to wishlist"}</button></ActionForm>
          {p.model_url && <div className="card mt-5 h-72"><Showcase model={p.model_url} poster={p.image ?? "/art/serum.svg"} onDemand /></div>}
          <details open className="card mt-5 p-4"><summary className="cursor-pointer font-serif text-lg">Description</summary><p className="mt-2 whitespace-pre-line text-sm leading-7">{p.description || p.short_description}</p></details>
          {Object.keys(p.specifications).length > 0 && <details className="card mt-3 p-4"><summary className="cursor-pointer font-serif text-lg">Specifications</summary><dl className="mt-2 divide-y divide-cream text-sm">{Object.entries(p.specifications).map(([k, v]) => <div key={k} className="grid grid-cols-2 gap-3 py-2"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl></details>}
        </div>
      </div>
      <section id="reviews" className="mt-12"><h2 className="h-section mb-3">Customer reviews</h2>
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-3">{p.reviews.length === 0 && <li className="text-sm text-muted">No reviews yet.</li>}{p.reviews.map((r, i) => <li key={i} className="card p-4"><Stars value={r.rating} className="text-sm" /><p className="mt-1 text-sm font-bold">{r.title}</p><p className="text-sm">{r.body}</p><p className="mt-1 text-xs text-muted">{r.author} · {date(r.created_at)}{r.verified_purchase && " · Verified purchase"}</p></li>)}</ul>
          {signed ? <ActionForm action={submitReview} hidden={{ product: p.id }} className="card h-fit p-4"><h3 className="mb-3 text-lg">Write a review</h3><label className="label">Rating<select name="rating" className="input mt-1" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label><div className="space-y-3"><Field label="Title" name="title" maxLength={100} /><Area label="Your review" name="body" required minLength={10} /><button className="btn w-full">Submit review</button></div></ActionForm>
            : <p className="card h-fit p-4 text-sm"><Link className="font-bold text-wine underline" href={`/account/login?next=/products/${p.slug}`}>Sign in</Link> to write a review.</p>}
        </div>
      </section>
      {[["Related products", p.related], ["You may also like", p.recommended], ["Recently viewed", recent]].map(([t, list]) => (list as Card[]).length ? <section key={t as string} className="mt-12"><h2 className="h-section mb-3">{t as string}</h2><ProductGrid items={(list as Card[]).slice(0, 4)} saved={wish} /></section> : null)}
      <RecentlySeen slug={p.slug} />
    </div>
  );
}
