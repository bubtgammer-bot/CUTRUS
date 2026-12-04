"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-3xl">Something went wrong</h1><p className="mt-3 text-muted">Please try again. If it keeps happening, contact us.</p><button className="btn mt-5" onClick={reset}>Try again</button></div></main>; }
