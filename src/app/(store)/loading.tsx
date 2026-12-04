export default function Loading() {
  return <div className="wrap grid grid-cols-2 gap-3 py-8 sm:grid-cols-4" aria-busy="true" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-60 animate-pulse rounded-2xl bg-cream" />)}</div>;
}
