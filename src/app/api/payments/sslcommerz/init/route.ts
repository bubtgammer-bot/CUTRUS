import { NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/session";
import { required } from "@/lib/supabase";
import { gatewayBase } from "@/lib/sslcommerz";
import type { Order } from "@/lib/types";

export async function POST(req: NextRequest) {
  const site = required("NEXT_PUBLIC_SITE_URL");
  if (req.headers.get("origin") !== new URL(site).origin) return new NextResponse("Forbidden", { status: 403 });
  const ref = String((await req.formData()).get("ref") ?? "");
  const o = await api<Order>("order_view", { p_ref: ref });
  if (o.method.kind !== "gateway" || o.payment_status !== "unpaid" || o.status !== "pending") return NextResponse.redirect(`${site}/order/${ref}`, 303);
  if (!process.env.SSLCOMMERZ_STORE_ID) return new NextResponse("Online payment is not configured.", { status: 503 });
  const back = `${site}/order/${ref}?gateway=1`;
  const body = new URLSearchParams({ store_id: required("SSLCOMMERZ_STORE_ID"), store_passwd: required("SSLCOMMERZ_STORE_PASSWORD"), total_amount: String(o.total), currency: "BDT", tran_id: o.order_number,
    success_url: `${site}/api/payments/sslcommerz/ipn?ref=${ref}`, fail_url: `${site}/api/payments/sslcommerz/ipn?ref=${ref}`, cancel_url: back, ipn_url: `${site}/api/payments/sslcommerz/ipn`,
    cus_name: o.customer_name, cus_email: o.email ?? "noreply@example.com", cus_phone: o.phone, cus_add1: o.address_line, cus_city: o.district_name, cus_country: "Bangladesh",
    shipping_method: "NO", product_name: "CUTRUS order", product_category: "retail", product_profile: "general" });
  const res = await fetch(`${gatewayBase()}/gwprocess/v4/api.php`, { method: "POST", body, cache: "no-store" });
  const data = (await res.json()) as { status?: string; GatewayPageURL?: string };
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) return new NextResponse("The payment provider could not start a session. Please try again.", { status: 502 });
  return NextResponse.redirect(data.GatewayPageURL, 303);
}
