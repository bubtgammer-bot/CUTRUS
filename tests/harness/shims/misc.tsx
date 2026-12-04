// Stand-ins for libraries that are not installed here: motion renders statically, 3D falls back to the poster image.
import { createElement, Fragment } from "react";
export const m = new Proxy({} as any, { get: (_, tag: string) => (cache[tag] ??= ({ initial, animate, exit, whileInView, viewport, transition, whileHover, whileTap, layout, ...p }: any) => createElement(tag, p)) });
const cache: Record<string, any> = {};
export const motion = m;
const Pass = ({ children }: any) => createElement(Fragment, null, children);
export const LazyMotion = Pass, MotionConfig = Pass, AnimatePresence = Pass;
export const domAnimation = {};
export default function dynamic() { return function Unavailable(): never { throw new Error("3D scene is not available in the offline harness"); }; }
export const Bodoni_Moda = () => ({ variable: "", className: "" }), Hanken_Grotesk = Bodoni_Moda;
