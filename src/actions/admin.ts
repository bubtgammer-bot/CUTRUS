"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, cookieBase, requireAdmin, token, YEAR } from "@/lib/session";
import { rpc, signInWithPassword, signOut, signOutOthers, uploadMedia, UserError } from "@/lib/supabase";
import { fieldsFor } from "@/lib/resources";
import type { FormState } from "@/lib/types";

// Every database function re-checks permissions; these actions only shape input.
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function attempt(fn: () => Promise<string | void>): Promise<FormState> {
  try { const m = await fn(); revalidatePath("/admin", "layout"); return { ok: true, message: m || "Done" }; }
  catch (e) { if (e instanceof UserError) return { ok: false, message: e.message }; throw e; }
}

export async function adminLogin(_: FormState, f: FormData): Promise<FormState> {
  try {
    const t = await signInWithPassword(s(f, "email"), String(f.get("password") ?? ""));
    if (!(await rpc("admin_me", {}, t.access_token))) return { ok: false, message: "This account has no staff access" };
    const jar = await cookies();
    jar.set("ct_at", t.access_token, { ...cookieBase, maxAge: t.expires_in });
    jar.set("ct_rt", t.refresh_token, { ...cookieBase, maxAge: 60 * 60 * 12 });
  } catch (e) { if (e instanceof UserError) return { ok: false, message: e.message }; throw e; }
  redirect("/admin");
}
export async function adminLogout() {
  const t = await token(); if (t) { try { await signOut(t); } catch {} }
  const jar = await cookies(); jar.delete("ct_at"); jar.delete("ct_rt");
  redirect("/admin/login");
}
export async function toggleSidebar(collapsed: boolean) {
  (await cookies()).set("ct_side", collapsed ? "1" : "0", { ...cookieBase, maxAge: YEAR });
}

export async function orderStatus(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_order_status", { p_order: s(f, "order"), p_status: s(f, "status"), p_note: s(f, "note"), p_restock: f.get("restock") === "on", p_courier: f.has("courier") ? s(f, "courier") : null, p_tracking: f.has("tracking") ? s(f, "tracking") : null }); return "Order updated"; });
}
export async function orderNote(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_order_note", { p_order: s(f, "order"), p_message: s(f, "message"), p_public: f.get("public") === "on" }); return "Note added"; });
}
export async function resolveRequest(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_request_resolve", { p_request: Number(s(f, "request")), p_action: s(f, "action"), p_resolution: s(f, "resolution"), p_restock: f.get("restock") === "on" }); });
}
export async function reviewPayment(_: FormState, f: FormData) {
  return attempt(async () => { const ok = f.get("decision") === "approve"; await api("admin_payment_review", { p_payment: s(f, "payment"), p_approve: ok, p_note: s(f, "note") }); return ok ? "Payment verified" : "Payment rejected"; });
}
export async function recordCod(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_record_cod", { p_order: s(f, "order"), p_reference: s(f, "reference") }); return "Cash recorded"; });
}
export async function recordRefund(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_refund", { p_order: s(f, "order"), p_amount: Number(s(f, "amount")), p_method: s(f, "method"), p_reference: s(f, "reference"), p_reason: s(f, "reason") }); return "Refund recorded"; });
}
export async function adjustStock(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_adjust_stock", { p_variant: s(f, "variant"), p_delta: Number(s(f, "delta")), p_reason: s(f, "reason") }); return "Stock updated"; });
}
export async function saveCustomer(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_customer_save", { p_id: s(f, "id"), p_notes: s(f, "notes"), p_tags: s(f, "tags").split(",").map((x) => x.trim()).filter(Boolean) }); return "Saved"; });
}

const MAGIC: [string, string, number[], number][] = [
  ["image/jpeg", "jpg", [0xff, 0xd8, 0xff], 0], ["image/png", "png", [0x89, 0x50, 0x4e, 0x47], 0], ["image/webp", "webp", [0x57, 0x45, 0x42, 0x50], 8],
  ["image/avif", "avif", [0x66, 0x74, 0x79, 0x70], 4], ["video/mp4", "mp4", [0x66, 0x74, 0x79, 0x70], 4], ["model/gltf-binary", "glb", [0x67, 0x6c, 0x54, 0x46], 0],
];
/** Validates by file signature, not by the name or type the browser claims. */
async function storeFile(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) throw new UserError("Files must be 8 MB or smaller");
  const buf = await file.arrayBuffer(); const head = new Uint8Array(buf.slice(0, 16));
  const kind = MAGIC.find(([mime, , sig, at]) => sig.every((b, i) => head[at + i] === b) && (sig[0] !== 0x66 || mime === file.type));
  if (!kind) throw new UserError("Allowed files: JPG, PNG, WebP, AVIF, MP4 or GLB");
  const t = await token(); if (!t) throw new UserError("Please sign in again");
  return uploadMedia(`${new Date().getFullYear()}/${crypto.randomUUID()}.${kind[1]}`, buf, kind[0], t);
}
const files = (f: FormData, k: string) => f.getAll(k).filter((x): x is File => typeof x !== "string" && x.size > 0);

export async function saveProduct(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin("products.manage");
  let id = "";
  const r = await attempt(async () => {
    const data = JSON.parse(s(f, "payload"));
    for (const file of files(f, "uploads")) data.media.push({ url: await storeFile(file), alt: data.name });
    id = await api<string>("admin_product_save", { p: data });
    return "Product saved";
  });
  if (r.ok && !s(f, "existing")) redirect(`/admin/products/${id}?saved=1`);
  return r;
}
export async function bulkProducts(_: FormState, f: FormData) {
  return attempt(async () => {
    const ids = f.getAll("ids").map(String); if (!ids.length) throw new UserError("Select at least one product");
    const n = await api<number>("admin_products_bulk", { p_ids: ids, p_action: s(f, "action") }); return `${n} product(s) updated`;
  });
}

export async function saveResource(_: FormState, f: FormData): Promise<FormState> {
  const resource = s(f, "_resource"), id = s(f, "_id");
  const r = await attempt(async () => {
    const data: Record<string, unknown> = {};
    for (const field of fieldsFor(resource)) {
      if (field.readOnly) continue;
      if (field.type === "bool") { data[field.name] = f.get(field.name) === "on"; continue; }
      if (field.type === "image") { const up = files(f, field.name + "_file")[0]; data[field.name] = up ? await storeFile(up) : s(f, field.name) || null; continue; }
      if (!f.has(field.name)) continue;
      let v: string | null = s(f, field.name);
      if (v === "" && !field.keepEmpty) v = null;
      if (v && field.type === "datetime") v = v + ":00+06:00";
      if (v && field.upper) v = v.toUpperCase();
      if (!(v === null && field.omitEmpty)) data[field.name] = v;
    }
    await api("admin_save", { p_resource: resource, p_id: id || null, p_data: data });
    return "Saved";
  });
  if (r.ok && !id) redirect(`/admin/manage/${resource}`);
  return r;
}
export async function deleteResource(_: FormState, f: FormData): Promise<FormState> {
  const resource = s(f, "_resource");
  const r = await attempt(async () => { await api("admin_delete", { p_resource: resource, p_id: s(f, "_id") }); });
  if (r.ok) redirect(`/admin/manage/${resource}`);
  return r;
}
export async function markRead(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_notifications_read", { p_id: s(f, "id") ? Number(s(f, "id")) : null }); });
}
export async function saveStaff(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_staff_save", { p_email: s(f, "email"), p_role: s(f, "role"), p_name: s(f, "name"), p_active: f.get("active") === "on" }); return "Staff member saved"; });
}
export async function saveRole(_: FormState, f: FormData) {
  return attempt(async () => { await api("admin_role_save", { p_key: s(f, "key"), p_name: s(f, "name"), p_permissions: f.getAll("permissions").map(String) }); return "Role saved"; });
}
export async function savePrefs(_: FormState, f: FormData) {
  return attempt(async () => {
    const shown = f.getAll("show").map(String);
    await api("admin_prefs_save", { p_muted: ["order", "payment", "request", "stock", "review", "support"].filter((k) => !shown.includes(k)) });
    return "Preferences saved";
  });
}
export async function endOtherSessions(_: FormState, __: FormData) {
  await requireAdmin();
  return attempt(async () => { await signOutOthers((await token())!); return "Other sessions signed out"; });
}
