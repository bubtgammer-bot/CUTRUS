"use client";
import { useState } from "react";
import { taka } from "@/lib/format";
import type { Dashboard } from "@/lib/types";
type Point = Dashboard["series"][number];
const day = (d: string) => new Date(d + "T00:00:00+06:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
/** Monotone-friendly smoothing: horizontal tangents never overshoot the data. */
function curve(p: [number, number][]) { return p.reduce((d, [x, y], i) => { if (!i) return `M${x},${y}`; const [a, b] = p[i - 1]; const m = (a + x) / 2; return `${d}C${m},${b} ${m},${y} ${x},${y}`; }, ""); }

export function TrendChart({ series, money }: { series: Point[]; money: boolean }) {
  const all = ([["orders", "Orders", "#7a2540"], ["cancelled", "Cancelled", "#c0453c"], ["customers", "New customers", "#587766"], ...(money ? [["revenue", "Revenue", "#b88a45"]] : [])] as [keyof Point, string, string][]);
  const [on, setOn] = useState<string[]>(money ? ["revenue", "orders"] : ["orders", "customers"]);
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, L = 8, n = series.length;
  const x = (i: number) => L + (n < 2 ? W / 2 : (i * (W - 2 * L)) / (n - 1));
  // Revenue is in taka and has its own scale; the three counts share one.
  const maxCount = Math.max(1, ...series.flatMap((s) => [s.orders, s.cancelled, s.customers]));
  const maxMoney = Math.max(1, ...series.map((s) => s.revenue));
  const y = (k: keyof Point, v: number) => H - 10 - (Math.max(v, 0) / (k === "revenue" ? maxMoney : maxCount)) * (H - 30);
  const h = hover === null ? null : series[hover];
  const empty = series.every((s) => !s.orders && !s.revenue && !s.customers && !s.cancelled);
  return (
    <figure>
      <div className="flex flex-wrap items-center gap-2">{all.map(([k, t, c]) => <button key={k} type="button" aria-pressed={on.includes(k)} onClick={() => setOn(on.includes(k) ? on.filter((z) => z !== k) : [...on, k])} className="flex min-h-8 items-center gap-2 text-xs">
        <span className="relative h-4 w-7 rounded-full" style={{ background: on.includes(k) ? c : "#d8cfcc" }}><span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all ${on.includes(k) ? "left-3.5" : "left-0.5"}`} /></span>{t}</button>)}</div>
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Daily trend" onPointerLeave={() => setHover(null)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }}>
          {[0, 1, 2, 3].map((i) => <line key={i} x1="0" x2={W} y1={10 + i * 66.6} y2={10 + i * 66.6} stroke="#efe8e5" />)}
          {all.filter((a) => on.includes(a[0])).map(([k, , c]) => <path key={k} d={curve(series.map((s, i) => [x(i), y(k, Number(s[k]))]))} fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round" />)}
          {h && <><line x1={x(hover!)} x2={x(hover!)} y1="0" y2={H} stroke="#b4626f" strokeDasharray="4 4" />{all.filter((a) => on.includes(a[0])).map(([k, , c]) => <circle key={k} cx={x(hover!)} cy={y(k, Number(h[k]))} r="4.5" fill={c} stroke="#fff" strokeWidth="2" />)}</>}
        </svg>
        {h && <div className="pointer-events-none absolute top-0 rounded-xl bg-white px-3 py-2 text-xs shadow-lift" style={hover! > n / 2 ? { right: `${100 - (x(hover!) / W) * 100 + 2}%` } : { left: `${(x(hover!) / W) * 100 + 2}%` }}><b>{day(h.date)}</b>{all.filter((a) => on.includes(a[0])).map(([k, t, c]) => <span key={k} className="block"><i className="mr-1 inline-block size-2 rounded-full" style={{ background: c }} />{t}: {k === "revenue" ? taka(h.revenue) : String(h[k])}</span>)}</div>}
        {empty && <p className="absolute inset-0 grid place-items-center text-sm text-muted">No activity in this period yet.</p>}
      </div>
      <div className="flex justify-between text-[11px] text-muted"><span>{n ? day(series[0].date) : ""}</span><span>Scale: counts to {maxCount}{money && ` · revenue to ${taka(maxMoney)}`}</span><span>{n ? day(series[n - 1].date) : ""}</span></div>
    </figure>
  );
}

export function Bars({ series, money }: { series: Point[]; money: boolean }) {
  const last = series.slice(-7); const val = (s: Point) => (money ? s.revenue : s.orders); const max = Math.max(1, ...last.map(val));
  return (
    <div role="img" aria-label={`${money ? "Revenue" : "Orders"} for the last ${last.length} days`} className="flex h-36 items-end justify-between gap-2">
      {last.map((s) => <div key={s.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[9px] text-muted">{val(s) > 0 ? (money ? taka(val(s)) : val(s)) : ""}</span><span className="w-2.5 rounded-full bg-gradient-to-t from-wine via-rose to-champagne" style={{ height: `${Math.max(val(s) / max, 0.02) * 100}%` }} /><span className="text-[9px] text-muted">{s.date.slice(8)}/{s.date.slice(5, 7)}</span></div>)}
    </div>
  );
}

export function Ring({ value, label, color }: { value: number | null; label: string; color: string }) {
  const v = value ?? 0;
  return <div className="text-center"><svg viewBox="0 0 40 40" className="mx-auto size-14"><circle cx="20" cy="20" r="16" fill="none" stroke="#efe8e5" strokeWidth="4.5" /><circle cx="20" cy="20" r="16" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" strokeDasharray={`${v} 100`} pathLength={100} transform="rotate(-90 20 20)" opacity={v ? 1 : 0} /><text x="20" y="23" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#2b2327">{value === null ? "—" : `${Math.round(v)}%`}</text></svg><p className="text-[11px] text-muted">{label}</p></div>;
}
