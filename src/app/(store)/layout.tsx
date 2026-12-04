import { BottomNav } from "@/components/store/BottomNav";
import { Footer } from "@/components/store/Chrome";
import { StoreHeader } from "@/components/store/StoreHeader";
import { Pwa } from "@/components/pwa/Pwa";
import { shell } from "@/lib/session";

export const dynamic = "force-dynamic";
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await shell();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <StoreHeader {...s} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer chrome={s.chrome} />
      <BottomNav wishCount={s.wishCount} />
      <Pwa />
    </>
  );
}
