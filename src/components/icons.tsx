// Original line icons drawn on a 24px grid.
const P: Record<string, string> = {
  menu: "M4 7h16M4 12h16M4 17h10", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", bell: "M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4",
  bag: "M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1", filter: "M4 5h16l-6 7v6l-4 2v-8z", heart: "M12 20s-8-4.800-8-11a4.300 4.300 0 0 1 8-2.500A4.300 4.300 0 0 1 20 9c0 6.200-8 11-8 11z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", box: "M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 15-5 16 0", plus: "M12 5v14M5 12h14", minus: "M5 12h14", arrow: "M5 12h14M13 6l6 6-6 6",
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", down: "M6 9l6 6 6-6", close: "M6 6l12 12M18 6L6 18", check: "M4 12l5 5L20 6",
  star: "M12 3l2.700 5.800 6.300.800-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.800z", truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5", cash: "M3 6h18v12H3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", return: "M9 7L4 12l5 5M4 12h11a5 5 0 0 0 0-10",
  chart: "M4 20V4M4 20h16M8 15l4-5 3 3 5-6", tag: "M3 12V4h8l10 10-8 8zM7.500 8.500h.01", users: "M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c.5-5 12.500-5 13 0M17 6a3 3 0 0 1 0 6M18 15c2.500.500 3.500 2 3.500 5",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7", card: "M3 6h18v12H3zM3 10h18M7 15h4", settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", doc: "M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h6", logout: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9", wifi: "M3 9a14 14 0 0 1 18 0M6.500 13a9 9 0 0 1 11 0M10 17a3.500 3.500 0 0 1 4 0",
};
export type IconName = keyof typeof P | string;
export function Icon({ name, className = "size-5", filled = false }: { name: IconName; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name] ?? P.grid} />
    </svg>
  );
}
export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return <span className={`font-serif text-2xl font-semibold tracking-[.22em] ${light ? "text-white" : "text-burgundy"} ${className}`}>CUTRUS</span>;
}
