import Link from "next/link";
import { ActionForm, Field } from "@/components/forms";
import { AreaPicker } from "@/components/store/AreaPicker";
import { changePassword, deleteAddress, logout, saveAddress, saveProfile } from "@/actions/account";
import { api, token } from "@/lib/session";
import { date, label } from "@/lib/format";
import type { Division } from "@/lib/types";
export const metadata = { title: "Profile", robots: { index: false } };
export default async function Account() {
  if (!(await token())) return <div className="wrap max-w-md pt-2 lg:pt-10"><h1 className="text-2xl sm:text-4xl">Profile</h1><div className="card mt-4 space-y-3 p-5"><p className="text-sm text-muted">An account is optional. It keeps your addresses, wishlist and history together.</p><Link href="/account/login" className="btn w-full">Sign in</Link><Link href="/account/register" className="btn-light w-full">Create account</Link></div><Links /></div>;
  const [a, locations] = await Promise.all([api<any>("account_get"), api<Division[]>("locations")]);
  const box = "card p-4";
  return (
    <div className="wrap max-w-3xl space-y-4 pt-2 lg:pt-8"><h1 className="text-2xl sm:text-4xl">Hello, {a.profile.full_name || a.profile.email}</h1><Links />
      <ActionForm action={saveProfile} className={`${box} grid gap-3 sm:grid-cols-2`}><h2 className="text-lg sm:col-span-2">Profile</h2><Field label="Name" name="name" defaultValue={a.profile.full_name} required /><Field label="Mobile" name="phone" defaultValue={a.profile.phone ?? ""} /><button className="btn sm:col-span-2">Save profile</button></ActionForm>
      <section className={box}><h2 className="text-lg">Address book</h2><ul className="divide-y divide-cream">{a.addresses.map((x: any) => <li key={x.id} className="flex justify-between gap-3 py-3 text-sm"><span><b>{x.label}</b>{x.is_default && " (default)"}<br />{x.recipient}, {x.phone}<br />{x.address_line}, {x.upazila}, {x.district}</span><ActionForm action={deleteAddress} hidden={{ id: x.id }} confirm="Delete this address?"><button className="text-xs text-red-700 underline">Delete</button></ActionForm></li>)}</ul>
        <details><summary className="cursor-pointer text-sm font-bold text-wine">Add an address</summary><ActionForm action={saveAddress} className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Label" name="label" defaultValue="Home" /><Field label="Recipient" name="recipient" required /><Field label="Mobile" name="phone" required /><Field label="Postcode (optional)" name="postcode" /><AreaPicker locations={locations} /><Field className="sm:col-span-2" label="Address" name="address_line" required /><label className="text-sm"><input type="checkbox" name="is_default" /> Make default</label><button className="btn sm:col-span-2">Save address</button></ActionForm></details></section>
      <section className={box}><h2 className="text-lg">Reviews</h2>{a.reviews.length ? a.reviews.map((r: any, i: number) => <p key={i} className="py-1 text-sm"><Link className="underline" href={`/products/${r.slug}`}>{r.product}</Link> · {r.rating}/5 · {r.status}</p>) : <p className="text-sm text-muted">None yet.</p>}</section>
      <section className={box}><h2 className="text-lg">Returns and cancellations</h2>{a.requests.length ? a.requests.map((r: any, i: number) => <p key={i} className="py-1 text-sm"><Link className="underline" href={`/order/${r.order_number}`}>{r.order_number}</Link> · {label(r.kind)} · {r.status} · {date(r.created_at)}</p>) : <p className="text-sm text-muted">None.</p>}</section>
      <ActionForm action={changePassword} className={`${box} space-y-3`}><h2 className="text-lg">Security</h2><Field label="New password (10+ characters)" name="password" type="password" minLength={10} required autoComplete="new-password" /><button className="btn">Change password</button></ActionForm>
      <form action={logout}><button className="btn-light w-full">Sign out</button></form>
    </div>
  );
}
function Links() {
  return <nav aria-label="Account" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["/orders", "Orders"], ["/wishlist", "Wishlist"], ["/track", "Track order"], ["/pages/support", "Support"]].map(([h, t]) => <Link key={h} href={h} className="btn-light">{t}</Link>)}</nav>;
}
