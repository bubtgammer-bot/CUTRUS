"use client";
import { useEffect, useState } from "react";

type Prompt = Event & { prompt: () => Promise<void> };
export function Pwa() {
  const [offline, setOffline] = useState(false);
  const [install, setInstall] = useState<Prompt | null>(null);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    const net = () => setOffline(!navigator.onLine);
    const bip = (e: Event) => { e.preventDefault(); try { if (!localStorage.getItem("ct_no_install")) setInstall(e as Prompt); } catch { setInstall(e as Prompt); } };
    net(); addEventListener("online", net); addEventListener("offline", net); addEventListener("beforeinstallprompt", bip);
    return () => { removeEventListener("online", net); removeEventListener("offline", net); removeEventListener("beforeinstallprompt", bip); };
  }, []);
  const dismiss = () => { setInstall(null); try { localStorage.setItem("ct_no_install", "1"); } catch {} };
  return (
    <div className="no-print fixed inset-x-3 bottom-24 z-50 mx-auto max-w-md space-y-2 lg:bottom-4">
      {offline && <p role="status" className="rounded-xl bg-charcoal px-4 py-2.5 text-center text-xs text-white">You are offline. Orders cannot be placed until you reconnect.</p>}
      {install && <div className="card flex items-center gap-3 p-3 text-sm"><span className="flex-1">Install CUTRUS for quicker access.</span><button className="btn btn-sm" onClick={() => { void install.prompt(); setInstall(null); }}>Install</button><button className="btn-light btn-sm" onClick={dismiss}>Not now</button></div>}
    </div>
  );
}
