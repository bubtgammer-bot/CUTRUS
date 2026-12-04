"use client";
import Link from "next/link";
import { ActionForm } from "@/components/forms";
import { Icon, Logo } from "@/components/icons";
import { subscribe } from "@/actions/shop";
import type { Cart, Chrome } from "@/lib/types";

const Badge = ({ n }: { n: number }) => (n > 0 ? <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-wine px-1 text-[10px] font-bold leading-[18px] text-white">{n}</span> : null);
const square = "relative grid size-11 shrink-0 place-items-center rounded-xl bg-white shadow-soft";

function Drawer({ chrome }: { chrome: Chrome }) {
  return (
    <details className="group lg:hidden">
      <summary aria-label="Menu" className={`${square} cursor-pointer list-none`}><Icon name="menu" /></summary>
      <div className="fixed inset-0 z-50 flex">
        <nav aria-label="Menu" className="rise h-full w-[82%] max-w-xs overflow-y-auto bg-ivory p-6 pb-28 shadow-lift">
          <Logo />
          <p className="label mt-7">Menu</p>
          {chrome.nav.filter((n) => n.location === "header").map((n) => <Link key={n.id} href={n.href} className="block py-2.5 font-serif text-lg">{n.label}</Link>)}
          <p className="label mt-5">Categories</p>
          {chrome.categories.map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`} className={`block py-2 text-sm ${c.parent_id ? "pl-4 text-muted" : ""}`}>{c.name}</Link>)}
          <Link href="/track" className="btn-light mt-6 w-full">Track an order</Link>
        </nav>
        <Link href="/" aria-label="Close menu" className="flex-1 bg-charcoal/40 backdrop-blur-sm" />
      </div>
    </details>
  );
}

export function Header({ chrome, cart, alerts, name, home }: { chrome: Chrome; cart: Cart; alerts: number; name: string | null; home?: boolean }) {
  return (
    <>
      {chrome.announcement && <Link href={chrome.announcement.cta_href || "/shop"} className="no-print block bg-burgundy px-4 py-2 text-center text-xs text-white">{chrome.announcement.title}</Link>}
      <header className="no-print wrap flex items-center gap-3 pb-3 pt-4 lg:hidden">
        <Drawer chrome={chrome} />
        <div className="min-w-0 flex-1">
          {home ? <>
            <p className="truncate text-[11.5px] text-muted">Hello{name ? `, ${name.split(" ")[0]}` : " there"}!</p>
            <p className="truncate font-serif text-[17px] font-semibold leading-tight">{chrome.settings.home_greeting_title}</p>
            <p className="truncate text-[10.5px] text-muted">{chrome.settings.home_greeting_sub}</p>
          </> : <Link href="/" className="block text-center"><Logo className="!text-lg" /></Link>}
        </div>
        <Link href="/notifications" aria-label={`Notifications, ${alerts} offers`} className={square}><Icon name="bell" /><Badge n={alerts} /></Link>
        <Link href="/cart" aria-label={`Bag, ${cart.count} items`} className={square}><Icon name="bag" /><Badge n={cart.count} /></Link>
      </header>
      <header className="no-print sticky top-0 z-30 hidden border-b border-beige/70 bg-ivory/85 backdrop-blur-xl lg:block">
        <div className="wrap flex h-20 items-center gap-8">
          <Link href="/" aria-label="CUTRUS home"><Logo /></Link>
          <nav aria-label="Main" className="flex gap-6 text-sm font-medium">
            {chrome.nav.filter((n) => n.location === "header").map((n) => <Link key={n.id} href={n.href} className="hover:text-wine">{n.label}</Link>)}
          </nav>
          <form action="/shop" className="relative ml-auto w-72"><Icon name="search" className="absolute left-4 top-3 size-5 text-muted" /><input name="q" aria-label="Search products" placeholder="Search for products…" className="input !rounded-full !pl-11" /></form>
          <div className="flex gap-1">
            {([["/account", "user", "Account", 0], ["/wishlist", "heart", "Wishlist", 0], ["/notifications", "bell", "Notifications", alerts], ["/cart", "bag", "Bag", cart.count]] as const).map(([h, i, l, n]) => <Link key={h} href={h} aria-label={l} className="relative grid size-11 place-items-center rounded-full hover:bg-white"><Icon name={i} /><Badge n={n} /></Link>)}
          </div>
        </div>
        <nav aria-label="Categories" className="wrap no-bar flex gap-6 overflow-x-auto pb-3 text-[13px] text-muted">
          {chrome.categories.filter((c) => !c.parent_id).map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`} className="whitespace-nowrap hover:text-wine">{c.name}</Link>)}
        </nav>
      </header>
    </>
  );
}

export function Newsletter() {
  return (
    <ActionForm action={subscribe} className="mx-auto mt-5 max-w-md">
      <div className="flex gap-2"><input className="input !rounded-full" type="email" name="email" required aria-label="Email address" placeholder="Your email address" /><button className="btn">Subscribe</button></div>
    </ActionForm>
  );
}

export function Footer({ chrome }: { chrome: Chrome }) {
  const links = chrome.nav.filter((n) => n.location === "footer");
  const s = chrome.settings;
  return (
    <footer className="no-print mt-14 bg-burgundy pb-28 pt-12 text-white/80 lg:pb-10">
      <div className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2"><Logo light /><p className="mt-3 max-w-xs text-sm">{s.tagline}</p>
          <p className="mt-4 space-y-1 text-sm">{[s.support_phone, s.support_email, s.address].filter(Boolean).map((x) => <span key={x} className="block">{x}</span>)}</p>
          <p className="mt-3 flex gap-4 text-sm">{s.facebook_url && <a href={s.facebook_url} rel="noreferrer">Facebook</a>}{s.instagram_url && <a href={s.instagram_url} rel="noreferrer">Instagram</a>}</p>
        </div>
        {[...new Set(links.map((l) => l.group_label))].map((g) => <nav key={g} aria-label={g}><p className="mb-3 font-serif text-white">{g}</p>{links.filter((l) => l.group_label === g).map((l) => <Link key={l.id} href={l.href} className="block py-1 text-sm hover:text-white">{l.label}</Link>)}</nav>)}
      </div>
      <p className="wrap mt-10 border-t border-white/15 pt-5 text-xs">© {new Date().getFullYear()} {s.store_name}. {s.footer_note}</p>
    </footer>
  );
}
