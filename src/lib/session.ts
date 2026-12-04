import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { rpc, UserError } from "./supabase";
import type { AdminMe, Cart, Chrome } from "./types";

export const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
export const YEAR = 60 * 60 * 24 * 365;

export async function token(): Promise<string | undefined> { return (await cookies()).get("ct_at")?.value; }
export async function cartToken(): Promise<string | null> { return (await cookies()).get("ct_cart")?.value ?? null; }
export async function cookieList(name: string): Promise<string[]> {
  return decodeURIComponent((await cookies()).get(name)?.value ?? "").split(",").filter((s) => /^[a-z0-9-]{1,80}$/i.test(s));
}

/** RPC as the current visitor (signed in or anonymous). */
export async function api<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  return rpc<T>(fn, args, await token());
}

export async function requireUser(next: string): Promise<string> {
  const t = await token();
  if (!t) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return t;
}

export async function adminMe(): Promise<AdminMe | null> {
  if (!(await token())) return null;
  try { return await api<AdminMe | null>("admin_me"); } catch { return null; }
}
export async function requireAdmin(permission?: string): Promise<AdminMe> {
  const me = await adminMe();
  if (!me) redirect("/admin/login");
  if (permission && !me.permissions.includes(permission)) redirect("/admin/denied");
  return me;
}

export async function shell(): Promise<{ chrome: Chrome; cart: Cart; wishCount: number; name: string | null; alerts: number }> {
  const t = await token();
  const [chrome, cart, feed] = await Promise.all([
    api<Chrome>("site_chrome"),
    api<Cart>("cart_get", { p_token: await cartToken() }),
    api<{ offers: unknown[]; updates: unknown[] }>("customer_feed"),
  ]);
  let wishCount = (await cookieList("ct_wish")).length;
  let name: string | null = null;
  if (t) {
    try {
      const a = await api<{ wishlist: unknown[]; profile: { full_name: string } }>("account_get");
      wishCount = a.wishlist.length; name = a.profile.full_name || null;
    } catch (e) { if (!(e instanceof UserError)) console.error(e); }
  }
  return { chrome, cart, wishCount, name, alerts: feed.offers.length };
}
