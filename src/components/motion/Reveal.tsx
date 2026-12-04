"use client";
import { m, LazyMotion, domAnimation, MotionConfig } from "framer-motion";

/** Scroll reveal. Content is visible without JavaScript: the offset is only a small translate. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <LazyMotion features={domAnimation}><MotionConfig reducedMotion="user">
      <m.div className={className} initial={false} whileInView={{ y: [14, 0], opacity: [0.4, 1] }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.55, ease: "easeOut" }}>{children}</m.div>
    </MotionConfig></LazyMotion>
  );
}
