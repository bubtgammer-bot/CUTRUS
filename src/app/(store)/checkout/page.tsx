import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { quote } from "@/actions/shop";
import { api, token } from "@/lib/session";
import type { Division } from "@/lib/types";
export const metadata = { title: "Checkout", robots: { index: false } };
export default async function Checkout() {
  const [q, locations] = await Promise.all([quote(null, null, ""), api<Division[]>("locations")]);
  if (!q.items.length) redirect("/cart");
  const account = (await token()) ? await api<any>("account_get") : null;
  return <div className="wrap pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Checkout</h1><p className="mt-1 text-sm text-muted">{account ? "Signed in." : "No account needed."}</p>
    <CheckoutForm initial={q} locations={locations} profile={account?.profile ?? null} addresses={account?.addresses ?? []} idempotencyKey={crypto.randomUUID()} /></div>;
}
