import Link from "next/link";
import { ActionForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { addToCart, toggleWish } from "@/actions/shop";
import { discount, taka } from "@/lib/format";
import type { Card } from "@/lib/types";

export function Stars({ value, count, className = "" }: { value: number; count?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-px text-champagne ${className}`} role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" filled={value >= i - 0.25} className="size-[1.1em]" />)}
      {count !== undefined && <span className="ml-1 text-muted">({count})</span>}
    </span>
  );
}

/** `compact` is the four-across mobile layout from the homepage reference. */
export function ProductCard({ p, compact = false, saved = false }: { p: Card; compact?: boolean; saved?: boolean }) {
  const off = discount(p.price, p.regular_price);
  const t = compact ? "text-[10.5px] sm:text-sm" : "text-[13px] sm:text-[15px]";
  const add = "grid size-6 place-items-center rounded-full bg-wine text-white transition hover:bg-burgundy after:absolute after:-inset-2 relative sm:size-9";
  return (
    <article className={`card group relative flex h-full flex-col ${compact ? "rounded-xl p-1 sm:rounded-2xl sm:p-2" : "p-2"}`}>
      <div className="relative">
        <Link href={`/products/${p.slug}`} className="block aspect-[7/8] overflow-hidden rounded-lg bg-gradient-to-b from-cream to-[#fbf1ec] sm:rounded-xl">
          {p.image && <img src={p.image} alt={p.name} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
        </Link>
        {(off > 0 || p.available <= 0) && <span className={`pill absolute bottom-1 left-1 !px-1.5 !py-0.5 !text-[9px] sm:!text-[11px] ${p.available <= 0 ? "bg-charcoal text-white" : "bg-wine text-white"}`}>{p.available <= 0 ? "Sold out" : `-${off}%`}</span>}
        <ActionForm action={toggleWish} hidden={{ product: p.id, slug: p.slug }} className="absolute right-0.5 top-0.5 [&_p]:sr-only">
          <button aria-label={`${saved ? "Remove" : "Save"} ${p.name} ${saved ? "from" : "to"} wishlist`} aria-pressed={saved} className="grid size-7 place-items-center rounded-full text-charcoal/70 hover:text-wine sm:size-9"><Icon name="heart" filled={saved} className={`size-4 sm:size-5 ${saved ? "text-wine" : ""}`} /></button>
        </ActionForm>
      </div>
      <div className={`flex flex-1 flex-col pt-1.5 ${compact ? "px-0.5" : "px-1"}`}>
        <h3 className={`!font-sans font-bold leading-tight ${compact ? "line-clamp-2 min-h-[2.5em] sm:line-clamp-1 sm:min-h-0" : "line-clamp-1"} ${t}`}><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
        <p className={`line-clamp-1 text-muted ${compact ? "text-[9px] sm:text-xs" : "text-[11px] sm:text-xs"}`}>{p.short_description || p.category}</p>
        <div className={`h-4 ${compact ? "text-[8px] sm:text-xs" : "text-[11px]"}`}>{p.review_count > 0 && <Stars value={p.rating} count={p.review_count} />}</div>
        <div className="mt-auto flex items-end justify-between gap-1 pt-1">
          <p className={`min-w-0 leading-tight ${t}`}><span className="font-bold">{taka(p.price)}</span>{off > 0 && <s className="block text-[9px] text-muted sm:text-xs">{taka(p.regular_price)}</s>}</p>
          {p.variant_count > 1 ? <Link href={`/products/${p.slug}`} aria-label={`Choose options for ${p.name}`} className={add}><Icon name="plus" className="size-3.5 sm:size-4" /></Link>
            : <ActionForm action={addToCart} hidden={{ variant: p.default_variant }} className="[&_p]:sr-only"><button disabled={p.available <= 0} aria-label={`Add ${p.name} to bag`} className={`${add} disabled:opacity-40`}><Icon name="plus" className="size-3.5 sm:size-4" /></button></ActionForm>}
        </div>
      </div>
    </article>
  );
}
export function ProductGrid({ items, saved = [] }: { items: Card[]; saved?: string[] }) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{items.map((p) => <li key={p.id}><ProductCard p={p} saved={saved.includes(p.id) || saved.includes(p.slug)} /></li>)}</ul>;
}
export function Empty({ title, text, href = "/shop", cta = "Browse products" }: { title: string; text: string; href?: string; cta?: string }) {
  return <div className="card mx-auto my-8 max-w-md p-8 text-center"><h2 className="text-xl">{title}</h2><p className="mt-2 text-sm text-muted">{text}</p><Link href={href} className="btn mt-5">{cta}</Link></div>;
}
