import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase";

function expiresSoon(jwt: string) {
  try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000 < Date.now() + 60_000; }
  catch { return true; }
}

// Keeps the session fresh. Authorization is enforced again by every page and by the database.
export async function proxy(req: NextRequest) {
  let access = req.cookies.get("ct_at")?.value;
  const refresh = req.cookies.get("ct_rt")?.value;
  let fresh: Awaited<ReturnType<typeof refreshSession>> | null = null;
  let drop = false;
  if (refresh && (!access || expiresSoon(access))) {
    try {
      fresh = await refreshSession(refresh);
      access = fresh.access_token;
      req.cookies.set("ct_at", fresh.access_token); req.cookies.set("ct_rt", fresh.refresh_token);
    } catch { drop = true; access = undefined; req.cookies.delete("ct_at"); req.cookies.delete("ct_rt"); }
  }
  const path = req.nextUrl.pathname;
  const res = path.startsWith("/admin") && path !== "/admin/login" && !access
    ? NextResponse.redirect(new URL("/admin/login", req.url))
    : NextResponse.next({ request: { headers: req.headers } });
  const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  if (fresh) { res.cookies.set("ct_at", fresh.access_token, { ...base, maxAge: fresh.expires_in }); res.cookies.set("ct_rt", fresh.refresh_token, { ...base, maxAge: 60 * 60 * 24 * 30 }); }
  if (drop) { res.cookies.delete("ct_at"); res.cookies.delete("ct_rt"); }
  if (path.startsWith("/admin") || path.startsWith("/account") || path.startsWith("/order") || path === "/checkout") res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/((?!_next|art/|icons/|sw.js|offline.html|favicon.ico).*)"] };
