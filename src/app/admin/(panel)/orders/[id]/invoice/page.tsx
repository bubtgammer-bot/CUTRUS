import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { Logo } from "@/components/icons";
import { api, requireAdmin } from "@/lib/session";
import { date, taka } from "@/lib/format";
import type { Chrome, Order } from "@/lib/types";
export const metadata = { title: "Invoice" };
export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders.manage");
  const id = (await params).id;
  const [o, { settings: s }] = await Promise.all([api<Order | null>("admin_order", { p_id: id }), api<Chrome>("site_chrome")]);
  if (!o) notFound();
  const vat = Number(s.vat_percent) || 0;
  return (
    <div className="mx-auto max-w-2xl"><div className="no-print mb-3 flex justify-end"><PrintButton /></div>
      <article className="card p-6 text-sm print:shadow-none">
        <div className="flex justify-between gap-4"><div><Logo /><p>{s.address}</p><p>{s.support_phone} {s.support_email}</p>{s.bin_number && <p>BIN: {s.bin_number}</p>}</div><div className="text-right"><h1 className="text-2xl">Invoice</h1><p>{o.order_number}</p><p>{date(o.created_at)}</p></div></div>
        <p className="mt-5"><b>Bill to</b><br />{o.customer_name}, {o.phone}<br />{o.address_line}, {o.upazila_name}, {o.district_name}</p>
        <table className="mt-5 w-full"><thead><tr className="border-b text-left"><th className="py-2">Item</th><th>Qty</th><th>Price</th><th className="text-right">Amount</th></tr></thead><tbody>{o.items.map((i) => <tr key={i.id} className="border-b border-cream"><td className="py-2">{i.product_name}<span className="block text-xs text-muted">{i.variant_label} {i.sku}</span></td><td>{i.quantity}</td><td>{taka(i.unit_price)}</td><td className="text-right">{taka(i.line_total)}</td></tr>)}</tbody></table>
        <dl className="ml-auto mt-3 w-56 space-y-1">{([["Subtotal", o.subtotal], ["Discount", -o.discount], ["Delivery", o.shipping_fee], ["Total", o.total]] as const).map(([a, b]) => <div key={a} className="flex justify-between"><dt>{a}</dt><dd>{b < 0 ? "−" : ""}{taka(Math.abs(b))}</dd></div>)}{vat > 0 && <div className="flex justify-between text-xs text-muted"><dt>Includes VAT {vat}%</dt><dd>{taka(((o.subtotal - o.discount) * vat) / (100 + vat))}</dd></div>}</dl>
        <p className="mt-5">Payment: {o.method.name} · {o.payment_status}</p>
      </article></div>
  );
}
