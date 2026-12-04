import { DashboardDesktop } from "@/components/admin/DashboardDesktop";
import { DashboardMobile } from "@/components/admin/DashboardMobile";
import { api, requireAdmin } from "@/lib/session";
import { flat, type Search } from "@/lib/format";
import type { Dashboard } from "@/lib/types";
export default async function Page({ searchParams }: { searchParams: Search }) {
  const me = await requireAdmin("dashboard.view");
  const sp = await flat(searchParams);
  const iso = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  let from = iso(sp.from); const to = iso(sp.to);
  const range = ["7", "30", "90", "365"].includes(sp.range ?? "") ? sp.range! : "30";
  if (!from && !to) from = new Date(Date.now() + 6 * 3600e3 - (Number(range) - 1) * 86400e3).toISOString().slice(0, 10);
  const d = await api<Dashboard>("admin_dashboard", { p_from: from, p_to: to });
  return <><div className="hidden lg:block"><DashboardDesktop d={d} me={me} range={sp.from || sp.to ? "" : range} /></div><div className="lg:hidden"><DashboardMobile d={d} me={me} range={range} tab={sp.tab ?? "overview"} /></div></>;
}
