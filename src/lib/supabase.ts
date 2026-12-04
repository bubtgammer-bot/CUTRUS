// Small server-side client for the Supabase REST, Auth and Storage APIs. Never import from client components.
export class UserError extends Error {}

const url = () => required("NEXT_PUBLIC_SUPABASE_URL");
const anon = () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY");
export function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}, token?: string, key?: string): Promise<T> {
  const apikey = key ?? anon();
  const res = await fetch(`${url()}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey, Authorization: `Bearer ${token ?? apikey}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) {
    let body: { code?: string; message?: string } = {};
    try { body = JSON.parse(text); } catch {}
    // P0001 = our own validation messages, 42501 = permission. Everything else stays private.
    if (body.code === "P0001" || (body.code === "42501" && body.message && !body.message.startsWith("permission denied"))) throw new UserError(body.message);
    console.error(`rpc ${fn} failed`, res.status, body.code, body.message);
    throw new Error("Request failed");
  }
  return (text ? JSON.parse(text) : null) as T;
}

export type Tokens = { access_token: string; refresh_token: string; expires_in: number };

async function auth<T>(path: string, body: unknown, token?: string, method = "POST"): Promise<T> {
  const res = await fetch(`${url()}/auth/v1/${path}`, {
    method,
    headers: { apikey: anon(), Authorization: `Bearer ${token ?? anon()}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new UserError(data.error_description || data.msg || data.message || "Authentication failed");
  return data as T;
}
export const signInWithPassword = (email: string, password: string) => auth<Tokens>("token?grant_type=password", { email, password });
export const refreshSession = (refresh_token: string) => auth<Tokens>("token?grant_type=refresh_token", { refresh_token });
export const signUp = (email: string, password: string, full_name: string) => auth<Partial<Tokens>>("signup", { email, password, data: { full_name } });
export const signOut = (token: string) => auth("logout", {}, token);
export const signOutOthers = (token: string) => auth("logout?scope=others", {}, token);
export const updatePassword = (token: string, password: string) => auth("user", { password }, token, "PUT");
export const recoverPassword = (email: string, redirectTo: string) => auth(`recover?redirect_to=${encodeURIComponent(redirectTo)}`, { email });

export async function uploadMedia(path: string, bytes: ArrayBuffer, type: string, token: string): Promise<string> {
  const res = await fetch(`${url()}/storage/v1/object/media/${path}`, {
    method: "POST", headers: { apikey: anon(), Authorization: `Bearer ${token}`, "Content-Type": type, "Cache-Control": "max-age=31536000" }, body: bytes,
  });
  if (!res.ok) throw new UserError("Upload was refused by storage");
  return `${url()}/storage/v1/object/public/media/${path}`;
}
