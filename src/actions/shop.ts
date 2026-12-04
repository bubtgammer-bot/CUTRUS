"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, cartToken, cookieBase, cookieList, token, YEAR } from "@/lib/session";
import { UserError } from "@/lib/supabase";
import type { Cart, FormState, Quote } from "@/lib/types";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function attempt(fn: () => Promise<string | void>): Promise<FormState> {
  try { const message = await fn(); return { ok: true, message: message || undefined }; }
  catch (e) { if (e instanceof UserError) return { ok: false, message: e.message }; throw e; }
}

async function updateCart(variant: string, quantity: number, mode: "add" | "set") {
  const cart = await api<Cart>("cart_update", { p_token: await cartToken(), p_variant: variant, p_quantity: quantity, p_mode: mode });
  if (cart.token) (await cookies()).set("ct_cart", cart.token, { ...cookieBase, maxAge: YEAR });
  revalidatePath("/", "layout");
}
export async function addToCart(_: FormState, f: FormData): Promise<FormState> {
  const r = await attempt(async () => { await updateCart(s(f, "variant"), Number(s(f, "quantity") || 1), "add"); return "Added to your bag"; });
  if (r.ok && f.get("intent") === "buy") redirect("/checkout");
  return r;
}
export async function setQuantity(_: FormState, f: FormData): Promise<FormState> {
  return attempt(() => updateCart(s(f, "variant"), Number(s(f, "quantity")), "set"));
}

export async function toggleWish(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    let on: boolean;
    if (await token()) on = await api<boolean>("wishlist_toggle", { p_product: s(f, "product") });
    else {
      const slug = s(f, "slug"); let list = await cookieList("ct_wish");
      on = !list.includes(slug); list = on ? [slug, ...list].slice(0, 12) : list.filter((x) => x !== slug);
      (await cookies()).set("ct_wish", list.join(","), { ...cookieBase, maxAge: YEAR });
    }
    revalidatePath("/", "layout");
    return on ? "Saved to wishlist" : "Removed from wishlist";
  });
}

export async function quote(upazila: number | null, method: number | null, coupon: string): Promise<Quote> {
  return api<Quote>("checkout_quote", { p_token: await cartToken(), p_upazila: upazila, p_method: method, p_coupon: coupon || null });
}

export async function placeOrder(_: FormState, f: FormData): Promise<FormState> {
  let ref = "";
  const r = await attempt(async () => {
    const keys = ["idempotency_key", "name", "phone", "email", "address", "postcode", "note", "upazila_id", "shipping_method_id", "payment_method", "coupon", "expected_total"];
    const p = Object.fromEntries(keys.map((k) => [k, s(f, k)]));
    const out = await api<{ order_number: string; access_token: string }>("place_order", { p: { ...p, cart_token: await cartToken() } });
    ref = out.access_token;
    const jar = await cookies();
    jar.set("ct_orders", [ref, ...(await cookieList("ct_orders")).filter((x) => x !== ref)].slice(0, 8).join(","), { ...cookieBase, maxAge: YEAR / 4 });
    revalidatePath("/", "layout");
  });
  if (ref) redirect(`/order/${ref}?placed=1`);
  return r;
}

export async function submitPayment(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    await api("payment_submit", { p_ref: s(f, "ref"), p_trx: s(f, "trx"), p_sender: s(f, "sender") });
    revalidatePath(`/order/${s(f, "ref")}`);
    return "Received. We will verify your payment before treating it as paid.";
  });
}
export async function requestOrderChange(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    await api("order_request", { p_ref: s(f, "ref"), p_kind: s(f, "kind"), p_reason: s(f, "reason") });
    revalidatePath(`/order/${s(f, "ref")}`);
    return "Your request has been sent";
  });
}
export async function trackOrder(_: FormState, f: FormData): Promise<FormState> {
  let ref = "";
  const r = await attempt(async () => {
    const o = await api<{ access_token: string } | null>("order_track", { p_number: s(f, "number"), p_phone: s(f, "phone") });
    if (!o) throw new UserError("No order matches that number and mobile");
    ref = o.access_token;
  });
  if (ref) redirect(`/order/${ref}`);
  return r;
}
export async function contact(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    if (s(f, "website")) return "Thank you"; // honeypot
    await api("contact_submit", { p_name: s(f, "name"), p_email: s(f, "email"), p_phone: s(f, "phone"), p_subject: s(f, "subject"), p_message: s(f, "message") });
    return "Thank you. We have your message.";
  });
}
export async function subscribe(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => { await api("newsletter_subscribe", { p_email: s(f, "email") }); return "You are on the list."; });
}
export async function submitReview(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    await api("review_submit", { p_product: s(f, "product"), p_rating: Number(s(f, "rating")), p_title: s(f, "title"), p_body: s(f, "body") });
    return "Thank you. Your review will appear after moderation.";
  });
}
