import Link from "next/link";
export default function Denied() { return <div className="card mx-auto mt-10 max-w-md p-8 text-center"><h1 className="text-2xl">No access</h1><p className="mt-2 text-sm text-muted">Your role does not include this area. Ask a Super Admin if you need it.</p><Link href="/admin" className="btn mt-4">Dashboard</Link></div>; }
