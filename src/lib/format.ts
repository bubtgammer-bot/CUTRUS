export const taka = (n: number | null | undefined) => "৳" + Math.round(Number(n ?? 0)).toLocaleString("en-IN");
export const date = (s: string) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
export const dateTime = (s: string) => new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
export const label = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
export const discount = (price: number, regular: number) => (regular > price ? Math.round((1 - price / regular) * 100) : 0);
export const safeNext = (n: unknown, fallback: string) => (typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : fallback);
export const qs = (base: Record<string, string | undefined>, patch: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v !== undefined && v !== "") p.set(k, String(v));
  return "?" + p.toString();
};
export type Search = Promise<Record<string, string | string[] | undefined>>;
export const flat = async (s: Search) => Object.fromEntries(Object.entries(await s).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Record<string, string | undefined>;
