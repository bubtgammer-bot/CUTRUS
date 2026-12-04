"use client";
import { useState } from "react";
export function Gallery({ media, name, video }: { media: { url: string; alt: string }[]; name: string; video: string | null }) {
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const cur = media[at];
  const point = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }; };
  return (
    <div>
      <button type="button" aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={!!zoom} onClick={(e) => setZoom(zoom ? null : e.detail ? point(e as unknown as React.PointerEvent<HTMLElement>) : { x: 50, y: 50 })} onPointerMove={(e) => zoom && setZoom(point(e))}
        className={`card block aspect-square w-full overflow-hidden bg-gradient-to-b from-cream to-blush/50 ${zoom ? "cursor-zoom-out touch-none" : "cursor-zoom-in"}`}>
        {cur ? <img src={cur.url} alt={cur.alt || name} className="size-full object-cover transition-transform duration-200" style={zoom ? { transform: "scale(2.2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} /> : <span className="text-sm text-muted">No image</span>}
      </button>
      {media.length > 1 && <div className="no-bar mt-3 flex gap-2 overflow-x-auto">{media.map((m, i) => <button key={i} type="button" onClick={() => { setAt(i); setZoom(null); }} aria-label={`Image ${i + 1}`} aria-current={i === at} className={`size-20 shrink-0 overflow-hidden rounded-xl bg-cream ${i === at ? "ring-2 ring-wine" : ""}`}><img src={m.url} alt="" className="size-full object-cover" /></button>)}</div>}
      {video && /^https:\/\//.test(video) && <video className="mt-3 w-full rounded-2xl" src={video} controls preload="none" playsInline />}
    </div>
  );
}
