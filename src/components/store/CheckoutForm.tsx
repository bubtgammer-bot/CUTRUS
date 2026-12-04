"use client";
import { useEffect, useState, useTransition } from "react";
import { ActionForm, Area, Field } from "@/components/forms";
import { placeOrder, quote } from "@/actions/shop";
import { taka } from "@/lib/format";
import type { Division, Quote } from "@/lib/types";

type Address = { id: string; label: string; recipient: string; phone: string; upazila_id: number; address_line: string; postcode: string | null };
export function CheckoutForm({ initial, locations, profile, addresses, idempotencyKey }: { initial: Quote; locations: Division[]; profile: { full_name: string; phone: string | null; email: string | null } | null; addresses: Address[]; idempotencyKey: string }) {
  const [q, setQ] = useState(initial);
  const [saved, setSaved] = useState<Address | null>(addresses[0] ?? null);
  const locate = (uid?: number) => { for (const v of locations) for (const d of v.districts) if (d.upazilas.some((u) => u.id === uid)) return [String(v.id), String(d.id), String(uid)]; return ["", "", ""]; };
  const [[div, dist, upa], setArea] = useState(() => locate(saved?.upazila_id));
  const [method, setMethod] = useState<number | null>(null);
  const [pay, setPay] = useState(initial.payment_methods[0]?.code ?? "");
  const [code, setCode] = useState(""); const [coupon, setCoupon] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    start(async () => {
      let next = await quote(upa ? Number(upa) : null, method, coupon);
      const first = next.shipping_options[0];
      if (first && !next.shipping_options.some((o) => o.id === method)) { setMethod(first.id); next = await quote(Number(upa), first.id, coupon); }
      setQ(next);
    });
  }, [upa, method, coupon]);
  const districts = locations.find((v) => String(v.id) === div)?.districts ?? [];
  const upazilas = districts.find((d) => String(d.id) === dist)?.upazilas ?? [];
  const option = q.shipping_options.find((o) => o.id === method);
  const methods = q.payment_methods.filter((m) => m.kind !== "cod" || option?.cod_allowed !== false);
  const chosen = methods.find((m) => m.code === pay) ?? methods[0];
  const select = (label: string, value: string, change: (v: string) => void, list: { id: number; name: string }[]) => <label className="block"><span className="label">{label}</span><select required className="input" value={value} onChange={(e) => change(e.target.value)}><option value="">Select</option>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>;
  const radio = (on: boolean) => `flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${on ? "border-wine bg-blush/40" : "border-beige"}`;
  return (
    <ActionForm action={placeOrder} className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px]" hidden={{ idempotency_key: idempotencyKey, upazila_id: upa, shipping_method_id: method ? String(method) : "", payment_method: chosen?.code ?? "", coupon: q.coupon_error ? "" : coupon, expected_total: String(q.total) }}>
      <div className="space-y-4">
        {addresses.length > 0 && <label className="card block p-4"><span className="label">Saved address</span><select className="input" value={saved?.id ?? ""} onChange={(e) => { const a = addresses.find((x) => x.id === e.target.value) ?? null; setSaved(a); setArea(locate(a?.upazila_id)); }}>{addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.address_line}</option>)}<option value="">A different address</option></select></label>}
        <section key={saved?.id ?? "new"} className="card grid gap-3 p-4 sm:grid-cols-2"><h2 className="text-lg sm:col-span-2">Contact</h2>
          <Field label="Full name" name="name" required autoComplete="name" defaultValue={saved?.recipient ?? profile?.full_name ?? ""} />
          <Field label="Mobile number" name="phone" type="tel" required placeholder="01XXXXXXXXX" autoComplete="tel" defaultValue={saved?.phone ?? profile?.phone ?? ""} />
          <Field className="sm:col-span-2" label="Email (optional)" name="email" type="email" autoComplete="email" defaultValue={profile?.email ?? ""} />
          <h2 className="mt-2 text-lg sm:col-span-2">Delivery address</h2>
          {select("Division", div, (v) => { setArea([v, "", ""]); setMethod(null); }, locations)}
          {select("District", dist, (v) => { setArea([div, v, ""]); setMethod(null); }, districts)}
          {select("Upazila / Thana", upa, (v) => setArea([div, dist, v]), upazilas)}
          <Field label="Postcode (optional)" name="postcode" inputMode="numeric" defaultValue={saved?.postcode ?? ""} />
          <div className="sm:col-span-2"><Area label="Detailed address" name="address" required rows={3} placeholder="House, road, area, landmark" defaultValue={saved?.address_line ?? ""} /></div>
          <div className="sm:col-span-2"><Field label="Delivery instructions (optional)" name="note" maxLength={500} /></div>
        </section>
        <section className="card space-y-2 p-4"><h2 className="text-lg">Delivery method</h2>
          {!upa && <p className="text-sm text-muted">Select your area to see delivery charges.</p>}
          {upa && !busy && !q.shipping_options.length && <p className="text-sm text-red-700">No delivery method serves this area yet. Please contact us.</p>}
          {q.shipping_options.map((o) => <label key={o.id} className={radio(method === o.id)}><input type="radio" checked={method === o.id} onChange={() => setMethod(o.id)} /><span className="flex-1"><b>{o.name}</b><span className="block text-xs text-muted">Estimated {o.eta_min_days}–{o.eta_max_days} days</span></span><b>{o.fee ? taka(o.fee) : "Free"}</b></label>)}
        </section>
        <section className="card space-y-2 p-4"><h2 className="text-lg">Payment</h2>
          {methods.map((m) => <label key={m.code} className={radio(chosen?.code === m.code)}><input type="radio" checked={chosen?.code === m.code} onChange={() => setPay(m.code)} /><span><b>{m.name}</b><span className="block text-xs text-muted">{m.instructions}</span>{chosen?.code === m.code && m.account_number && <span className="mt-1 block font-bold text-wine">Pay to: {m.account_number}</span>}</span></label>)}
          {chosen?.kind === "manual" && <p className="text-xs text-muted">Place the order first, then submit your transaction ID on the next screen.</p>}
        </section>
      </div>
      <aside className="card h-fit p-5 lg:sticky lg:top-40" aria-busy={busy}><h2 className="text-lg">Order summary</h2>
        <ul className="mt-3 space-y-2 text-sm">{q.items.map((i) => <li key={i.variant_id} className="flex justify-between gap-3"><span>{i.name} <span className="text-muted">{i.variant_label} × {i.quantity}</span></span><span>{taka(i.line_total)}</span></li>)}</ul>
        <div className="mt-4 flex gap-2"><input className="input uppercase" aria-label="Coupon code" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCoupon(code); } }} /><button type="button" className="btn-light" onClick={() => setCoupon(code.trim())}>Apply</button></div>
        {q.coupon_error && <p className="mt-1 text-xs text-red-700">{q.coupon_error}</p>}
        <dl className="mt-4 space-y-1.5 border-t border-cream pt-3 text-sm">
          {([["Subtotal", taka(q.subtotal)], ["Discount", q.discount ? "−" + taka(q.discount) : taka(0)], ["Delivery", q.shipping_fee === null ? "—" : taka(q.shipping_fee)]] as const).map(([a, b]) => <div key={a} className="flex justify-between"><dt>{a}</dt><dd>{b}</dd></div>)}
          <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd>{taka(q.total)}</dd></div></dl>
        <button className="btn mt-4 w-full" disabled={busy || !method || !chosen}>{busy ? "Updating…" : "Confirm order"}</button>
      </aside>
    </ActionForm>
  );
}
