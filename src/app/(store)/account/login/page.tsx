import Link from "next/link";
import { ActionForm, Field } from "@/components/forms";
import { login } from "@/actions/account";
import { flat, safeNext, type Search } from "@/lib/format";
export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Search }) {
  const next = safeNext((await flat(searchParams)).next, "/account");
  return <div className="wrap max-w-sm pt-4 lg:pt-12"><h1 className="text-3xl">Sign in</h1><ActionForm action={login} hidden={{ next }} className="card mt-4 space-y-3 p-5"><Field label="Email" name="email" type="email" required autoComplete="email" /><Field label="Password" name="password" type="password" required autoComplete="current-password" /><button className="btn w-full">Sign in</button></ActionForm><p className="mt-3 flex justify-between text-sm"><Link className="underline" href="/account/register">Create account</Link><Link className="underline" href="/account/forgot">Forgot password?</Link></p></div>;
}
