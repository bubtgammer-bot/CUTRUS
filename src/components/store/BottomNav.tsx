"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

const items = [
  { href: "/", label: "Home", icon: "home", match: /^\/$/ },
  { href: "/categories", label: "Categories", icon: "grid", match: /^\/(categories|shop|products|collections)/ },
  { href: "/wishlist", label: "Wishlist", icon: "heart", match: /^\/wishlist/ },
  { href: "/orders", label: "Orders", icon: "box", match: /^\/(orders?|track|cart|checkout)(\/|$)/ },
  { href: "/account", label: "Profile", icon: "user", match: /^\/account/ },
];

/** Floating bar with a real cut-out: two white slabs and a curved notch slide together under the raised active circle. */
export function BottomNav({ wishCount }: { wishCount: number }) {
  const path = usePathname() ?? "/";
  const active = items.findIndex((i) => i.match.test(path));
  const centre = `${(Math.max(active, 0) + 0.5) * 20}%`;
  const ease = "transition-[left,opacity] duration-500 ease-[cubic-bezier(.34,1.3,.5,1)]";
  return (
    <nav aria-label="Primary" className="no-print fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="relative mx-auto h-[66px] max-w-md">
        <div aria-hidden className="absolute inset-0 drop-shadow-[0_6px_18px_rgba(90,24,48,.20)]">
          <div className="relative h-full overflow-hidden rounded-[26px]">
            {active < 0 ? <div className="h-full bg-white" /> : (
              <div className={`absolute top-0 flex h-full w-[1288px] -translate-x-1/2 ${ease}`} style={{ left: centre }}>
                <div className="h-full w-[600px] bg-white" />
                <svg width="88" height="66" viewBox="0 0 88 66" className="-mx-px w-[90px] shrink-0 fill-white">
                  <path d="M0 0C10 0 12 5 14 11C19 26 30 36 44 36S69 26 74 11C76 5 78 0 88 0V66H0Z" />
                </svg>
                <div className="h-full w-[600px] bg-white" />
              </div>
            )}
          </div>
        </div>
        {active >= 0 && <span aria-hidden className={`absolute -top-[22px] size-[52px] -translate-x-1/2 rounded-full bg-white shadow-lift ring-2 ring-wine/80 ${ease}`} style={{ left: centre }} />}
        <ul className="relative grid h-full grid-cols-5">
          {items.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={on ? "page" : undefined} className="relative flex h-full flex-col items-center justify-end pb-2.5">
                  <span className={`absolute left-1/2 -translate-x-1/2 transition-all duration-500 ${on ? "-top-[9px] text-wine" : "top-[13px] text-muted"}`}>
                    <Icon name={item.icon} className={on ? "size-6" : "size-[22px]"} />
                    {item.icon === "heart" && wishCount > 0 && <span className="absolute -right-2.5 -top-2 grid size-4 place-items-center rounded-full bg-wine text-[9px] font-bold text-white">{wishCount}</span>}
                  </span>
                  <span className={`text-[11px] leading-none ${on ? "font-bold text-charcoal" : "text-muted"}`}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
