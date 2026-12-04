import { NextResponse, type NextRequest } from "next/server";
import { required } from "@/lib/supabase";
import { confirmPayment } from "@/lib/sslcommerz";

// Nothing in this request is trusted. The val_id is re-validated server-to-server before the database is touched.
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const valId = String(form.get("val_id") ?? "");
  let outcome = "ignored";
  if (valId) { try { outcome = await confirmPayment(valId); } catch (e) { console.error("sslcommerz validation failed", e); outcome = "error"; } }
  const ref = req.nextUrl.searchParams.get("ref");
  if (ref && /^[0-9a-f-]{36}$/i.test(ref)) return NextResponse.redirect(`${required("NEXT_PUBLIC_SITE_URL")}/order/${ref}?gateway=1`, 303);
  return NextResponse.json({ outcome }, { status: outcome === "error" ? 502 : 200 });
}
