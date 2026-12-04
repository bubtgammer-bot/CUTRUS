import Link from "next/link";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/motion/Reveal";
import { Newsletter } from "@/components/store/Chrome";
import { HeroSlider } from "@/components/store/HeroSlider";
import { ProductCard } from "@/components/store/ProductCard";
import { Showcase } from "@/components/three/Showcase";
import { api, cookieList, token } from "@/lib/session";
import type { Banner, Card, Home, Section } from "@/lib/types";

const FLAGS: Record<string, string> = { best_sellers: "?flag=best", new_arrivals: "?flag=new", featured: "?flag=featured", trending: "?flag=trending", seasonal: "?flag=seasonal", offers: "?sale=1" };

function Head({ s, href }: { s: Section; href?: string }) {
  return (
    <div className="mb-2.5 flex items-end justify-between gap-3 sm:mb-5">
      <div>{s.eyebrow && <p className="hidden text-[11px] font-semibold uppercase tracking-[.2em] text-rose sm:block">{s.eyebrow}</p>}<h2 className="!font-sans text-[15px] font-bold sm:!font-serif sm:text-3xl sm:font-medium">{s.title}</h2></div>
      {href && <Link href={href} className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium sm:text-sm">View All <Icon name="arrow" className="size-4" /></Link>}
    </div>
  );
}

function Promo({ b }: { b: Banner }) {
  return (
    <div className="relative flex aspect-[348/112] items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#f8e0d7] to-[#fbede6] sm:aspect-[4/1] lg:rounded-[2rem]">
      {b.image_url && <img src={b.image_url} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-[60%] object-cover object-right" />}
      <div className="relative w-[64%] pl-4 sm:w-1/2 sm:pl-12">
        <p className="text-[10px] font-semibold text-wine sm:text-sm">{b.eyebrow}</p>
        <h2 className="text-[16px] font-semibold leading-tight sm:text-4xl">{b.title}</h2>
        <p className="mt-0.5 max-w-[85%] text-[9px] text-muted sm:text-base">{b.body}</p>
        {b.cta_label && <Link href={b.cta_href || "/shop"} className="mt-2 inline-flex items-center gap-2 rounded-full bg-white py-0.5 pl-3 pr-0.5 text-[10px] font-bold text-wine shadow-soft sm:mt-4 sm:text-sm">{b.cta_label}<span className="grid size-5 place-items-center rounded-full bg-wine text-white sm:size-8"><Icon name="arrow" className="size-3" /></span></Link>}
      </div>
      {b.badge && <span className="absolute bottom-2 right-2 grid size-14 place-items-center rounded-full bg-white/95 p-1 text-center font-serif text-sm font-semibold leading-none text-wine shadow-soft sm:bottom-6 sm:right-8 sm:size-24 sm:text-2xl">{b.badge}</span>}
    </div>
  );
}

export default async function HomePage() {
  const home = await api<Home>("home_payload");
  const signed = await token();
  const saved: string[] = signed ? (await api<{ wishlist: Card[] }>("account_get")).wishlist.map((w) => w.id) : await cookieList("ct_wish");
  const isSaved = (p: Card) => saved.includes(p.id) || saved.includes(p.slug);
  const by = (k: string) => home.banners.filter((b) => b.placement === k);
  const promos = by("promo");
  let promoAt = 0;
  // Search and filter sit directly under the hero, as in the mobile reference.
  const search = (
    <div className="flex gap-2.5 lg:hidden">
      <form action="/shop" className="relative flex-1"><Icon name="search" className="absolute left-4 top-3.5 size-[18px] text-muted" /><input name="q" aria-label="Search products" placeholder="Search for products…" className="h-[46px] w-full rounded-full bg-white pl-11 pr-4 text-[13px] shadow-soft outline-none focus:ring-2 focus:ring-blush" /></form>
      <Link href="/shop?filters=1" aria-label="Filter products" className="grid size-[46px] place-items-center rounded-full bg-white shadow-soft"><Icon name="filter" /></Link>
    </div>
  );
  return (
    <div className="wrap space-y-4 lg:space-y-16 lg:pt-5">
      <HeroSlider slides={by("hero")} />
      {search}
      {home.sections.map((s) => {
        if (s.kind === "categories") return s.items.length ? (
          <section key={s.id} aria-label={s.title}>
            <h2 className="mb-6 hidden text-center text-3xl lg:block">{s.title}</h2>
            <ul className="no-bar flex gap-1 overflow-x-auto lg:justify-center lg:gap-8">
              {[...s.items, { id: 0, name: "Offers", slug: "", image_url: "/art/offer.svg" }].map((c: any, i: number) => (
                <li key={c.id} className="min-w-[54px] flex-1 lg:flex-none">
                  <Link href={c.id ? `/shop?category=${c.slug}` : "/shop?sale=1"} className="group flex flex-col items-center gap-1.5">
                    <span className={`grid aspect-square w-full max-w-[52px] place-items-center overflow-hidden rounded-full transition group-hover:-translate-y-1 sm:max-w-none sm:w-20 lg:w-28 ${i === 0 ? "bg-[#f4d3c6]" : "bg-[#f9e9e2]"}`}>{c.image_url && <img src={c.image_url} alt="" className="size-[72%] object-contain" />}</span>
                    <span className="text-center text-[10.5px] leading-tight sm:text-sm">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
        if (s.kind === "promo") { const b = promos[promoAt++ % Math.max(promos.length, 1)]; return b ? <Reveal key={s.id}><Promo b={b} /></Reveal> : null; }
        if (s.kind === "editorial") return by("editorial").slice(0, 1).map((b) => (
          <Reveal key={s.id}><section className="grid overflow-hidden rounded-[2rem] bg-burgundy text-white md:grid-cols-2">
            <div className="p-8 md:p-14"><p className="text-xs tracking-[.25em] text-champagne">{b.eyebrow}</p><h2 className="mt-3 text-3xl md:text-5xl">{b.title}</h2><p className="mt-4 max-w-md text-sm leading-7 text-white/75">{b.body}</p>{b.cta_label && <Link href={b.cta_href} className="btn-light mt-6">{b.cta_label}</Link>}</div>
            <div className="hidden min-h-72 md:block"><Showcase poster={b.image_url || "/art/editorial.svg"} /></div>
          </section></Reveal>
        ));
        if (s.kind === "collections") return s.items.length ? (
          <section key={s.id}><Head s={s} /><ul className="grid grid-cols-3 gap-2 sm:gap-5">{s.items.map((c: any) => <li key={c.id}><Link href={`/collections/${c.slug}`} className="card group relative block aspect-[4/3] overflow-hidden bg-blush">{c.image_url && <img src={c.image_url} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" />}<span className="absolute inset-x-1.5 bottom-1.5 rounded-lg bg-white/80 p-1.5 backdrop-blur-md sm:inset-x-3 sm:bottom-3 sm:rounded-xl sm:p-3"><span className="line-clamp-2 block font-serif text-[11px] leading-tight sm:text-lg">{c.name}</span><span className="line-clamp-1 hidden text-xs text-muted sm:block">{c.description}</span></span></Link></li>)}</ul></section>
        ) : null;
        if (s.kind === "intro") return <Reveal key={s.id}><section className="mx-auto max-w-2xl py-4 text-center"><p className="text-[11px] uppercase tracking-[.25em] text-rose">{s.eyebrow}</p><h2 className="mt-2 text-2xl sm:text-4xl">{s.title}</h2><p className="mt-3 text-sm leading-7 text-muted">{s.body}</p></section></Reveal>;
        if (s.kind === "trust") return (
          <section key={s.id} aria-label={s.title} className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["cash", "Cash on delivery", "Pay when it arrives"], ["truck", "Across Bangladesh", "Charges shown before you order"], ["shield", "Verified payments", "Checked by our team"], ["return", "Returns", "Request from your order page"]].map(([i, a, b]) => <div key={a} className="card p-4"><Icon name={i} className="size-6 text-wine" /><p className="mt-2 text-sm font-bold">{a}</p><p className="text-xs text-muted">{b}</p></div>)}</section>
        );
        if (s.kind === "newsletter") return <section key={s.id} className="rounded-[2rem] bg-blush/60 px-5 py-10 text-center"><h2 className="text-2xl sm:text-3xl">{s.title}</h2><p className="mt-2 text-sm text-muted">{s.body}</p><Newsletter /></section>;
        // Product rails: four across on phones from 360px, two below that.
        return s.items.length ? (
          <section key={s.id}><Head s={s} href={`/shop${FLAGS[s.kind] ?? ""}`} />
            <ul className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4 sm:gap-5">{(s.items as Card[]).slice(0, 4).map((p) => <li key={p.id}><ProductCard p={p} compact saved={isSaved(p)} /></li>)}</ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
