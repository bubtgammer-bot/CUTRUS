import Link from "next/link";
import { ActionForm } from "@/components/forms";
import { Empty } from "@/components/store/ProductCard";
import { setQuantity } from "@/actions/shop";
import { api, cartToken } from "@/lib/session";
import { taka } from "@/lib/format";
import type { Cart } from "@/lib/types";
export const metadata = { title: "Your bag" };
export default async function CartPage() {
  const cart = await api<Cart>("cart_get", { p_token: await cartToken() });
  if (!cart.items.length) return <div className="wrap"><Empty title="Your bag is empty" text="Products you add will wait for you here." /></div>;
  const blocked = cart.items.some((i) => i.quantity > i.available);
  const step = (variant: string, quantity: number, text: string, aria: string) => <ActionForm action={setQuantity} hidden={{ variant, quantity: String(quantity) }} className="[&_p]:max-w-40"><button aria-label={aria} className="grid size-9 place-items-center rounded-full border border-beige bg-white">{text}</button></ActionForm>;
  return (
    <div className="wrap pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Your bag</h1>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">{cart.items.map((i) => (
          <li key={i.variant_id} className="card flex gap-3 p-3">
            <img src={i.image ?? "/art/serum.svg"} alt="" className="size-24 rounded-xl bg-cream object-cover" />
            <div className="min-w-0 flex-1"><Link href={`/products/${i.slug}`} className="font-bold">{i.name}</Link><p className="text-xs text-muted">{[i.variant_label, i.sku].filter(Boolean).join(" · ")}</p><p className="text-sm">{taka(i.unit_price)}</p>
              {i.quantity > i.available && <p className="text-xs font-bold text-red-700">{i.available > 0 ? `Only ${i.available} available` : "No longer in stock"}</p>}
              <div className="mt-2 flex items-start gap-2">{step(i.variant_id, i.quantity - 1, "−", "Decrease quantity")}<span className="pt-2 text-sm font-bold">{i.quantity}</span>{step(i.variant_id, i.quantity + 1, "+", "Increase quantity")}
                <ActionForm action={setQuantity} hidden={{ variant: i.variant_id, quantity: "0" }} className="ml-2 pt-2"><button className="text-xs text-wine underline">Remove</button></ActionForm></div>
            </div>
            <p className="font-bold">{taka(i.line_total)}</p>
          </li>))}</ul>
        <aside className="card h-fit p-5">
          <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd className="font-bold">{taka(cart.subtotal)}</dd></div>
            {cart.savings > 0 && <div className="flex justify-between text-sage"><dt>You save</dt><dd>{taka(cart.savings)}</dd></div>}
            <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>Calculated from your area</dd></div></dl>
          {blocked ? <p className="mt-4 text-sm text-red-700">Adjust the highlighted items to continue.</p> : <Link href="/checkout" className="btn mt-5 w-full">Checkout</Link>}
          <Link href="/shop" className="mt-3 block text-center text-sm underline">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
