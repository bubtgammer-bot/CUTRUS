import { ActionForm, Area, Field } from "@/components/forms";
import { contact } from "@/actions/shop";
import { api } from "@/lib/session";
import type { Chrome } from "@/lib/types";
export const metadata = { title: "Contact us" };
export default async function Contact() {
  const { settings: s } = await api<Chrome>("site_chrome");
  return <div className="wrap grid max-w-4xl gap-6 pt-2 md:grid-cols-[1fr_1.4fr] lg:pt-10"><div><h1 className="text-2xl sm:text-4xl">Contact us</h1><p className="mt-2 text-sm leading-7 text-muted">Questions about a product, an order or a return? Send a message.</p><ul className="mt-4 space-y-1 text-sm">{s.support_phone && <li><a href={`tel:${s.support_phone}`}>{s.support_phone}</a></li>}{s.support_email && <li><a href={`mailto:${s.support_email}`}>{s.support_email}</a></li>}{s.address && <li>{s.address}</li>}</ul></div>
    <ActionForm action={contact} className="card grid gap-3 p-5"><Field label="Name" name="name" required /><div className="grid gap-3 sm:grid-cols-2"><Field label="Email" name="email" type="email" /><Field label="Mobile" name="phone" type="tel" /></div><Field label="Subject" name="subject" required /><Area label="Message" name="message" required minLength={10} /><input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" /><button className="btn">Send message</button></ActionForm></div>;
}
