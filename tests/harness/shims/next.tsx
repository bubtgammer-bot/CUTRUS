// Minimal browser stand-ins for the Next.js APIs the app uses. TEST/PREVIEW USE ONLY.
import { createElement, forwardRef } from "react";
export class Signal extends Error { constructor(public kind: "redirect" | "notFound", public url = "") { super(kind + " " + url); } }
const read = () => Object.fromEntries(document.cookie.split("; ").filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
export async function cookies() {
  return {
    get: (n: string) => { const v = read()[n]; return v === undefined || v === "" ? undefined : { name: n, value: v }; },
    set: (n: string, v: string, o: { maxAge?: number } = {}) => { document.cookie = `${n}=${encodeURIComponent(v)}; path=/; max-age=${o.maxAge ?? 86400}`; },
    delete: (n: string) => { document.cookie = `${n}=; path=/; max-age=0`; },
  };
}
export async function headers() { return new Headers({ host: location.host, origin: location.origin }); }
export function redirect(url: string): never { location.assign(url); throw new Signal("redirect", url); }
export function notFound(): never { throw new Signal("notFound"); }
export const usePathname = () => location.pathname;
export const useSearchParams = () => new URLSearchParams(location.search);
export const useRouter = () => ({ push: (u: string) => location.assign(u), replace: (u: string) => location.replace(u), refresh: () => dispatchEvent(new Event("revalidate")), back: () => history.back() });
export function revalidatePath() { setTimeout(() => dispatchEvent(new Event("revalidate")), 30); }
export const revalidateTag = revalidatePath;
export const Link = forwardRef<HTMLAnchorElement, any>(({ prefetch, scroll, replace, ...p }, ref) => createElement("a", { ...p, ref }));
export default Link;
