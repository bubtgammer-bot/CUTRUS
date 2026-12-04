import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminShell } from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s · CUTRUS Admin" }, robots: { index: false, follow: false } };
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return <AdminShell me={me} collapsed={(await cookies()).get("ct_side")?.value === "1"}>{children}</AdminShell>;
}
