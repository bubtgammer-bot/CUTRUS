import { date, dateTime, label, taka } from "@/lib/format";
import type { Order } from "@/lib/types";
const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
export function OrderSummary({ o }: { o: Order }) {
  const at = STEPS.indexOf(o.status);
  return (
    <>
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-2xl">{o.order_number}</h1><p className="text-xs text-muted">{date(o.created_at)}</p></div>
          <div className="flex gap-2"><span className="pill bg-blush text-wine">{label(o.status)}</span><span className="pill bg-cream">Payment: {o.payment_status === "submitted" ? "awaiting verification" : label(o.payment_status).toLowerCase()}</span></div></div>
        {at >= 0 && <ol className="mt-5 grid grid-cols-5 gap-1" aria-label="Delivery progress">{STEPS.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className="text-center text-[10px] sm:text-xs"><span className={`mb-1 block h-1.5 rounded-full ${i <= at ? "bg-wine" : "bg-beige"}`} />{label(s)}</li>)}</ol>}
        {(o.courier || o.tracking_code) && <p className="mt-3 text-sm">Courier: {o.courier || "—"} · Tracking: {o.tracking_code || "—"}</p>}
      </div>
      <div className="card mt-4 p-5">
        <ul className="divide-y divide-cream">{o.items.map((i) => <li key={i.id} className="flex gap-3 py-2.5 text-sm">{i.image_url && <img src={i.image_url} alt="" className="size-14 rounded-lg bg-cream object-cover" />}<span className="flex-1"><b>{i.product_name}</b><span className="block text-xs text-muted">{i.variant_label} · {i.sku} · {taka(i.unit_price)} × {i.quantity}</span></span><b>{taka(i.line_total)}</b></li>)}</ul>
        <dl className="mt-3 space-y-1 border-t border-cream pt-3 text-sm">{([["Subtotal", o.subtotal], ["Discount", -o.discount], ["Delivery", o.shipping_fee], ["Total", o.total]] as const).map(([a, b]) => <div key={a} className={`flex justify-between ${a === "Total" ? "text-base font-bold" : ""}`}><dt>{a}</dt><dd>{b < 0 ? "−" + taka(-b) : taka(b || 0)}</dd></div>)}</dl>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="card p-4 text-sm"><h2 className="mb-1 text-lg">Delivering to</h2>{o.customer_name}<br />{o.phone}<br />{o.address_line}<br />{o.upazila_name}, {o.district_name}, {o.division_name} {o.postcode}<p className="mt-2 text-muted">{o.shipping_method_name} · {o.method.name}</p></div>
        <div className="card p-4 text-sm"><h2 className="mb-1 text-lg">Activity</h2><ul className="space-y-1.5">{o.events.filter((e) => e.is_public).map((e, i) => <li key={i}>{e.message}<span className="block text-xs text-muted">{dateTime(e.created_at)}</span></li>)}</ul>
          {o.refunds.map((r) => <p key={r.reference} className="mt-2 font-semibold">Refunded {taka(r.amount)} ({r.reference})</p>)}
          {o.requests.map((r) => <p key={r.id} className="mt-2">{label(r.kind)} request: <b>{r.status}</b> {r.resolution}</p>)}</div>
      </div>
    </>
  );
}
