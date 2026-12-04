import Link from "next/link";
export default function NotFound() { return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-5xl">Not found</h1><p className="mt-3 text-muted">That page does not exist or is no longer available.</p><Link href="/" className="btn mt-5">Go home</Link></div></main>; }
