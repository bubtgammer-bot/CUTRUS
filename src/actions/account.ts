"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, cartToken, cookieBase, token } from "@/lib/session";
import { recoverPassword, required, rpc, signInWithPassword, signOut, signUp, updatePassword, UserError, type Tokens } from "@/lib/supabase";
import { safeNext } from "@/lib/format";
import type { FormState } from "@/lib/types";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function attempt(fn: () => Promise<string | void>): Promise<FormState> {
  try { const m = await fn(); return { ok: true, message: m || undefined }; }
  catch (e) { if (e instanceof UserError) return { ok: false, message: e.message }; throw e; }
}
async function startSession(t: Tokens) {
  const jar = await cookies();
  jar.set("ct_at", t.access_token, { ...cookieBase, maxAge: t.expires_in });
  jar.set("ct_rt", t.refresh_token, { ...cookieBase, maxAge: 60 * 60 * 24 * 30 });
  // Merge the guest bag into the account.
  try { await rpc("cart_get", { p_token: await cartToken() }, t.access_token); } catch (e) { console.error(e); }
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const r = await attempt(async () => { await startSession(await signInWithPassword(s(f, "email"), String(f.get("password") ?? ""))); });
  if (r.ok) redirect(safeNext(f.get("next"), "/account"));
  return r;
}
export async function register(_: FormState, f: FormData): Promise<FormState> {
  let signedIn = false;
  const r = await attempt(async () => {
    const pw = String(f.get("password") ?? "");
    if (pw.length < 10) throw new UserError("Use a password of at least 10 characters");
    const t = await signUp(s(f, "email"), pw, s(f, "name"));
    if (t.access_token) { await startSession(t as Tokens); signedIn = true; return; }
    return "Check your email to confirm your account, then sign in.";
  });
  if (signedIn) redirect("/account");
  return r;
}
export async function logout() {
  const t = await token();
  if (t) { try { await signOut(t); } catch {} }
  const jar = await cookies();
  for (const c of ["ct_at", "ct_rt", "ct_cart", "ct_orders"]) jar.delete(c);
  redirect("/");
}
export async function forgotPassword(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    await recoverPassword(s(f, "email"), `${required("NEXT_PUBLIC_SITE_URL")}/account/reset`);
    return "If that email has an account, a reset link is on its way.";
  });
}
export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    const pw = String(f.get("password") ?? "");
    if (pw.length < 10) throw new UserError("Use a password of at least 10 characters");
    const t = s(f, "recovery_token") || (await token());
    if (!t) throw new UserError("Please sign in again");
    await updatePassword(t, pw);
    return "Password updated";
  });
}
export async function saveProfile(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => { await api("profile_save", { p_name: s(f, "name"), p_phone: s(f, "phone") }); revalidatePath("/account"); return "Saved"; });
}
export async function saveAddress(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => {
    await api("address_save", { p: { id: s(f, "id"), label: s(f, "label"), recipient: s(f, "recipient"), phone: s(f, "phone"), upazila_id: s(f, "upazila_id"), address_line: s(f, "address_line"), postcode: s(f, "postcode"), is_default: f.get("is_default") === "on" } });
    revalidatePath("/account"); return "Address saved";
  });
}
export async function deleteAddress(_: FormState, f: FormData): Promise<FormState> {
  return attempt(async () => { await api("address_delete", { p_id: s(f, "id") }); revalidatePath("/account"); });
}
