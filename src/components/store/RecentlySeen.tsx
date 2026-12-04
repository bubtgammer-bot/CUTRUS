"use client";
import { useEffect } from "react";
export function RecentlySeen({ slug }: { slug: string }) {
  useEffect(() => {
    const prev = decodeURIComponent(document.cookie.match(/(?:^|; )ct_recent=([^;]*)/)?.[1] ?? "").split(",").filter((s) => s && s !== slug);
    document.cookie = `ct_recent=${encodeURIComponent([slug, ...prev].slice(0, 8).join(","))}; path=/; max-age=2592000; samesite=lax`;
  }, [slug]);
  return null;
}
