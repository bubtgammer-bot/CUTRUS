import { required, rpc } from "./supabase";
export const gatewayBase = () => (process.env.SSLCOMMERZ_LIVE === "true" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com");

export async function confirmPayment(valId: string): Promise<string> {
  const q = new URLSearchParams({ val_id: valId, store_id: required("SSLCOMMERZ_STORE_ID"), store_passwd: required("SSLCOMMERZ_STORE_PASSWORD"), format: "json" });
  const res = await fetch(`${gatewayBase()}/validator/api/validationserverAPI.php?${q}`, { cache: "no-store" });
  const v = (await res.json()) as { status?: string; tran_id?: string; currency_type?: string; currency_amount?: string; val_id?: string; bank_tran_id?: string; risk_level?: string };
  if (!["VALID", "VALIDATED"].includes(v.status ?? "") || v.risk_level === "1" || !v.tran_id) return "not_valid";
  const key = required("SUPABASE_SERVICE_ROLE_KEY");
  return rpc<string>("gateway_confirm", { p_order_number: v.tran_id, p_method: "sslcommerz", p_provider_ref: v.bank_tran_id || valId, p_amount: Number(v.currency_amount), p_currency: v.currency_type }, key, key);
}
