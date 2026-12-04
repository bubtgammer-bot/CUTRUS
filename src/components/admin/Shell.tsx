"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, Logo } from "@/components/icons";
import { adminLogout, toggleSidebar } from "@/actions/admin";
import { isActive, NAV } from "./nav";
import type { AdminMe } from "@/lib/types";

/* Sidebar after the reference: a deep glass panel of rounded pills; the active item becomes a light tab
   that flows into the content area through two inverted corners. Collapsed, items become circles. */
function Items({ me, slim, close }: { me: AdminMe; slim: boolean; close?: () => void }) {
  const path = usePathname() ?? "/admin";
  return (
    <ul className={`py-3 ${slim ? "space-y-0.5 px-3" : "space-y-1 pl-3"}`}>
      {NAV.filter((n) => me.permissions.includes(n.perm)).map((n) => {
        const on = isActive(path, n);
        const count = n.label === "Payments" ? me.to_verify : n.label === "Support Inbox" ? me.new_messages : 0;
        return (
          <li key={n.href} className="group relative">
            {on && !slim && <>
              <span aria-hidden className="pointer-events-none absolute -top-4 right-0 size-4 bg-[radial-gradient(circle_at_0_0,transparent_15.5px,#f6f2f0_16px)]" />
              <span aria-hidden className="pointer-events-none absolute -bottom-4 right-0 size-4 bg-[radial-gradient(circle_at_0_100%,transparent_15.5px,#f6f2f0_16px)]" />
            </>}
            <Link href={n.href} onClick={close} aria-current={on ? "page" : undefined} aria-label={slim ? n.label : undefined} title={slim ? n.label : undefined}
              className={`relative flex items-center gap-3 text-[13px] font-semibold transition-all duration-300 ${slim ? "mx-auto size-9 justify-center rounded-full" : `h-10 pl-3 pr-3 ${on ? "rounded-l-full" : "mr-3 rounded-full"}`} ${on ? "bg-[#f6f2f0] text-burgundy shadow-[0_0_22px_rgba(246,222,216,.25)]" : "bg-gradient-to-r from-white/[.13] to-white/[.03] text-white/90 ring-1 ring-inset ring-white/[.06] hover:from-white/25"}`}>
              <Icon name={n.icon} className="size-[18px] shrink-0" />
              {!slim && <span className="flex-1 truncate">{n.label}</span>}
              {count > 0 && <span className={`grid min-w-5 place-items-center rounded-full bg-champagne px-1 text-[10px] font-bold text-charcoal ${slim ? "absolute -right-1 -top-1" : ""}`}>{count}</span>}
            </Link>
            {slim && <span role="tooltip" className="pointer-events-none absolute left-[62px] top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-charcoal px-3 py-1.5 text-xs text-white opacity-0 shadow-lift transition group-focus-within:opacity-100 group-hover:opacity-100">{n.label}</span>}
          </li>
        );
      })}
    </ul>
  );
}

const TABS = [["/admin", "home", "Home", "dashboard.view"], ["/admin/orders", "box", "Orders", "orders.manage"], ["/admin/payments", "card", "Payments", "payments.manage"], ["/admin/notifications", "bell", "Alerts", "dashboard.view"], ["/admin/inventory", "layers", "Stock", "inventory.manage"]] as const;

export function AdminShell({ me, collapsed, children }: { me: AdminMe; collapsed: boolean; children: React.ReactNode }) {
  const [slim, setSlim] = useState(collapsed);
  const [open, setOpen] = useState(false);
  const path = usePathname() ?? "/admin";
  const title = NAV.find((n) => isActive(path, n))?.label ?? (path === "/admin/security" ? "Account & Security" : "Command Center");
  const flip = () => { setSlim(!slim); void toggleSidebar(!slim); };
  const panel = "bg-[radial-gradient(120%_60%_at_30%_0%,#a8506a_0%,#6e1f39_38%,#3a0f22_72%,#1c0a12_100%)]";
  const bell = (
    <Link href="/admin/notifications" aria-label={`Notifications, ${me.unread} unread`} className="relative grid size-10 place-items-center rounded-full bg-white shadow-soft"><Icon name="bell" className="size-[18px]" />{me.unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-wine px-1 text-[10px] font-bold text-white">{me.unread}</span>}</Link>
  );
  return (
    <div className="min-h-screen bg-[#f6f2f0] lg:flex">
      <aside className={`no-print sticky top-0 z-40 hidden h-screen shrink-0 flex-col transition-[width] duration-300 lg:flex ${panel} ${slim ? "w-[76px]" : "w-[248px]"}`}>
        <div className={`flex h-20 items-center ${slim ? "justify-center" : "justify-between px-4"}`}>
          {slim ? <span className="grid size-11 place-items-center rounded-full bg-white/15 font-serif text-xl text-white ring-1 ring-white/25 backdrop-blur">C</span> : <Logo light className="!text-lg" />}
          {!slim && <button onClick={flip} aria-label="Collapse sidebar" aria-expanded="true" className="grid size-8 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25"><Icon name="left" className="size-4" /></button>}
        </div>
        {slim && <button onClick={flip} aria-label="Expand sidebar" aria-expanded="false" className="mx-auto grid size-7 shrink-0 place-items-center rounded-full bg-white/15 text-white"><Icon name="right" className="size-4" /></button>}
        <nav aria-label="Admin" className={`no-bar min-h-0 flex-1 ${slim ? "[@media(max-height:860px)]:overflow-y-auto" : "overflow-y-auto"}`}><Items me={me} slim={slim} /></nav>
        <form action={adminLogout} className="p-3"><button aria-label="Sign out" className={`flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 text-xs font-semibold text-white hover:bg-white/20 ${slim ? "mx-auto w-11" : "w-full"}`}><Icon name="logout" className="size-4" />{!slim && "Sign out"}</button></form>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="no-print flex items-center gap-4 px-4 py-4 lg:px-8">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center lg:hidden"><Icon name="menu" /></button>
          <p className="flex-1 text-center lg:hidden"><Logo className="!text-base" /></p>
          <p className="hidden font-serif text-2xl font-semibold lg:block">{title}</p>
          <form action="/admin/search" className="relative mx-auto hidden w-full max-w-md lg:block"><input name="q" aria-label="Search the admin" placeholder="Search orders, products, customers…" className="h-11 w-full rounded-full bg-[#e9e3e1] pl-5 pr-12 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-blush" /><Icon name="search" className="absolute right-4 top-3 size-5 text-muted" /></form>
          <Link href="/admin/search" aria-label="Search" className="grid size-10 place-items-center lg:hidden"><Icon name="search" /></Link>
          <div className="hidden items-center gap-3 lg:flex">{bell}
            <Link href="/admin/security" aria-label="My account and security" className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-burgundy font-serif text-white">{me.name.slice(0, 1).toUpperCase()}</span>
              <span className="leading-tight"><span className="block text-sm font-bold">{me.name}</span><span className="text-[11px] text-muted">{me.role}</span></span>
            </Link>
          </div>
        </header>
        <main className="px-4 pb-28 lg:px-8 lg:pb-10">{children}</main>
      </div>

      {open && <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
        <div className={`rise h-full w-[78%] max-w-xs overflow-y-auto rounded-r-3xl ${panel}`}><div className="flex items-center justify-between px-5 pt-5"><Logo light className="!text-lg" /><button onClick={() => setOpen(false)} aria-label="Close menu" className="text-white"><Icon name="close" /></button></div>
          <p className="px-5 pt-2 text-xs text-white/70">{me.name} · {me.role}</p><Items me={me} slim={false} close={() => setOpen(false)} />
          <div className="px-4 pt-4"><Link href="/admin/security" onClick={() => setOpen(false)} className="btn-light w-full">Account and security</Link></div>
          <form action={adminLogout} className="p-4"><button className="btn-light w-full">Sign out</button></form></div>
        <button aria-label="Close menu" className="flex-1 bg-charcoal/50" onClick={() => setOpen(false)} />
      </div>}

      <nav aria-label="Admin shortcuts" className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-beige bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="flex justify-around">{TABS.filter((t) => me.permissions.includes(t[3])).map(([h, i, l]) => { const on = h === "/admin" ? path === h : path.startsWith(h); return (
          <li key={h}><Link href={h} aria-current={on ? "page" : undefined} className={`relative flex w-16 flex-col items-center gap-0.5 py-2.5 text-[10px] ${on ? "font-bold text-wine" : "text-charcoal/70"}`}><Icon name={i} className="size-[22px]" />{l}{i === "bell" && me.unread > 0 && <span className="absolute right-4 top-2 size-2 rounded-full bg-wine" />}<span className={`absolute bottom-0.5 h-1 w-6 rounded-full ${on ? "bg-wine" : ""}`} /></Link></li>); })}</ul>
      </nav>
    </div>
  );
}
