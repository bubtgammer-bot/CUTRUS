"use client";
import { usePathname } from "next/navigation";
import { Header } from "./Chrome";
import type { Cart, Chrome } from "@/lib/types";

export function StoreHeader(props: { chrome: Chrome; cart: Cart; alerts: number; name: string | null }) {
  return <Header {...props} home={(usePathname() ?? "/") === "/"} />;
}
