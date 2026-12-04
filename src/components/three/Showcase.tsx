"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";

const Scene = dynamic(() => import("./Scene"), { ssr: false });
class Guard extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
function capable() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4) return false;
  return !!document.createElement("canvas").getContext("webgl2");
}
/** Static image first. 3D loads only on capable devices (and, for products, on request). */
export function Showcase({ model, poster, onDemand = false }: { model?: string; poster: string; onDemand?: boolean }) {
  const [ok, setOk] = useState(false); const [on, setOn] = useState(!onDemand);
  useEffect(() => { setOk(capable()); }, []);
  const still = <img src={poster} alt="" className="size-full object-contain" loading="lazy" />;
  return (
    <div className="relative size-full">
      {ok && on ? <Guard fallback={still}><Scene model={model} /></Guard> : still}
      {ok && onDemand && <button type="button" className="btn-light btn-sm absolute bottom-3 right-3" onClick={() => setOn(!on)}>{on ? "Photo" : "View in 3D"}</button>}
    </div>
  );
}
