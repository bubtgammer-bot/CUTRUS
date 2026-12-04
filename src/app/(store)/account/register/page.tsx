import Link from "next/link";
import { ActionForm, Field } from "@/components/forms";
import { register } from "@/actions/account";
export const metadata = { title: "Create account" };
export default function Register() {
  return <div className="wrap max-w-sm pt-4 lg:pt-12"><h1 className="text-3xl">Create account</h1><ActionForm action={register} className="card mt-4 space-y-3 p-5"><Field label="Full name" name="name" required /><Field label="Email" name="email" type="email" required /><Field label="Password (10+ characters)" name="password" type="password" minLength={10} required autoComplete="new-password" /><button className="btn w-full">Create account</button></ActionForm><Link className="mt-3 block text-sm underline" href="/account/login">I already have an account</Link></div>;
}
