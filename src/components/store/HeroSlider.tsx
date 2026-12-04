"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import type { Banner } from "@/lib/types";

export function HeroSlider({ slides }: { slides: Banner[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { const el = track.current; if (el && !el.matches(":hover, :focus-within")) go((Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length); }, 6000);
    return () => clearInterval(t);
  }, [slides.length]);
  if (!slides.length) return null;
  return (
    <section aria-roledescription="carousel" aria-label="Promotions">
      <div ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-bar flex snap-x snap-mandatory overflow-x-auto rounded-2xl lg:rounded-[2rem]">
        {slides.map((b, i) => (
          <article key={b.id} className="relative flex aspect-[348/216] w-full shrink-0 snap-center items-center overflow-hidden bg-gradient-to-br from-[#fbeae3] to-[#f3d5cc] sm:aspect-[21/9] lg:aspect-[25/9]">
            {b.image_url && <img src={b.image_url} alt="" className="absolute inset-y-0 right-0 h-full w-[56%] object-contain object-right-bottom sm:w-[55%]" loading={i ? "lazy" : "eager"} fetchPriority={i ? "auto" : "high"} />}
            <div className="relative z-10 w-[57%] pl-5 sm:w-1/2 sm:pl-12 lg:pl-20">
              {b.eyebrow && <span className="pill bg-white/90 !text-[9px] tracking-wide text-wine sm:!text-xs">{b.eyebrow}</span>}
              <h2 className="mt-2.5 text-balance text-[19px] font-medium leading-[1.22] sm:text-4xl lg:text-6xl">{b.title}</h2>
              <p className="mt-2 max-w-[92%] text-[10.5px] leading-4 text-muted sm:text-base sm:leading-6">{b.body}</p>
              {b.cta_label && <Link href={b.cta_href || "/shop"} className="mt-3 inline-flex items-center gap-3 rounded-full bg-white py-1 pl-4 pr-1 text-[11px] font-bold text-wine shadow-soft sm:mt-6 sm:text-sm">{b.cta_label}<span className="grid size-6 place-items-center rounded-full bg-wine text-white sm:size-9"><Icon name="arrow" className="size-3.5" /></span></Link>}
            </div>
          </article>
        ))}
      </div>
      {slides.length > 1 && <div className="mt-2.5 flex justify-center gap-1">
        {slides.map((b, i) => <button key={b.id} type="button" onClick={() => go(i)} aria-label={`Show slide ${i + 1}`} aria-current={i === at} className="grid h-4 place-items-center px-0.5"><span className={`block h-1.5 rounded-full transition-all ${i === at ? "w-4 bg-wine" : "w-1.5 bg-rose/35"}`} /></button>)}
      </div>}
    </section>
  );
}
