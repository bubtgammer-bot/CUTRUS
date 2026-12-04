import { ActionForm, Field } from "@/components/forms";
import { Logo } from "@/components/icons";
import { adminLogin } from "@/actions/admin";
export const metadata = { title: "Admin sign in", robots: { index: false } };
export default function AdminLogin() {
  return <main className="grid min-h-screen place-items-center bg-[radial-gradient(100%_70%_at_30%_0%,#8e3a55,#3a0f22_60%,#1c0a12)] p-5"><div className="w-full max-w-sm rounded-3xl bg-white/95 p-7 shadow-lift"><Logo /><h1 className="mt-4 text-2xl">Business Command Center</h1><p className="text-sm text-muted">Staff access only.</p><ActionForm action={adminLogin} className="mt-5 space-y-3"><Field label="Email" name="email" type="email" required autoComplete="username" /><Field label="Password" name="password" type="password" required autoComplete="current-password" /><button className="btn w-full">Sign in</button></ActionForm></div></main>;
}
