import { NextResponse, type NextRequest } from "next/server";
import { adminMe, api } from "@/lib/session";
import { toCsv } from "@/lib/csv";
export async function GET(req: NextRequest) {
  const me = await adminMe();
  if (!me?.permissions.includes("reports.view")) return new NextResponse("Forbidden", { status: 403 });
  const q = req.nextUrl.searchParams;
  const kind = (q.get("kind") ?? "sales").replace(/[^a-z]/g, "");
  const iso = (v: string | null, d: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : d);
  const rows = await api<Record<string, unknown>[]>("admin_report", { p_kind: kind, p_from: iso(q.get("from"), "2000-01-01"), p_to: iso(q.get("to"), "2100-01-01") });
  return new NextResponse("﻿" + toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="cutrus-${kind}.csv"`, "Cache-Control": "private, no-store" } });
}
