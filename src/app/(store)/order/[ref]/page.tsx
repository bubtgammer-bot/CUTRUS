import { notFound } from "next/navigation";
import { ActionForm, Area, Field } from "@/components/forms";
import { OrderSummary } from "@/components/store/OrderSummary";
import { requestOrderChange, submitPayment } from "@/actions/shop";
import { api } from "@/lib/session";
import { UserError } from "@/lib/supabase";
import { flat, taka, type Search } from "@/lib/format";
import type { Order } from "@/lib/types";
export const metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" as const };
export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Search }) {
  const ref = (await params).ref; const sp = await flat(searchParams);
  let o: Order;
  try { o = await api<Order>("order_view", { p_ref: ref }); } catch (e) { if (e instanceof UserError) notFound(); throw e; }
  const canPay = o.method.kind === "manual" && ["unpaid", "rejected"].includes(o.payment_status) && !["cancelled", "returned"].includes(o.status);
  const kind = ["pending", "confirmed", "processing"].includes(o.status) ? "cancel" : o.status === "delivered" ? "return" : null;
  const open = o.requests.some((r) => r.kind === kind && ["open", "approved"].includes(r.status));
  return (
    <div className="wrap max-w-3xl pt-2 lg:pt-8">
      {sp.placed && <p className="mb-4 rounded-2xl bg-sage/15 p-4 text-sm font-semibold text-sage">Thank you. Your order is placed. Keep order number {o.order_number} and your mobile number for tracking.</p>}
      {sp.gateway && <p className="mb-4 rounded-2xl bg-cream p-4 text-sm">Returned from the payment page. The status below changes only after the payment is validated with the provider.</p>}
      <OrderSummary o={o} />
      {canPay && <ActionForm action={submitPayment} hidden={{ ref }} className="card mt-4 grid gap-3 p-4"><h2 className="text-lg">Submit your payment</h2>
        <p className="text-sm">Send <b>{taka(o.total)}</b> via {o.method.name} to <b className="text-wine">{o.method.account_number}</b>. {o.method.instructions}</p>
        <Field label="Transaction ID / reference" name="trx" required /><Field label="Your sender number or account" name="sender" required /><button className="btn">Submit for verification</button></ActionForm>}
      {o.method.kind === "gateway" && o.payment_status === "unpaid" && o.status === "pending" && <form action="/api/payments/sslcommerz/init" method="post" className="card mt-4 p-4"><input type="hidden" name="ref" value={ref} /><button className="btn w-full">Pay {taka(o.total)} online</button></form>}
      {kind && !open && <details className="card mt-4 p-4"><summary className="cursor-pointer text-sm font-bold">Request {kind === "cancel" ? "cancellation" : "a return"}</summary><ActionForm action={requestOrderChange} hidden={{ ref, kind }} className="mt-3 space-y-3"><Area label="Reason" name="reason" required minLength={5} /><button className="btn">Send request</button></ActionForm></details>}
    </div>
  );
}
