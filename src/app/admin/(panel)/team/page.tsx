import { Title } from "@/components/admin/ui";
import { ActionForm, Field } from "@/components/forms";
import { saveRole, saveStaff } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { label } from "@/lib/format";
export const metadata = { title: "Staff and roles" };
export default async function Team() {
  await requireAdmin("staff.manage");
  const t = await api<{ staff: any[]; roles: { key: string; name: string; permissions: string[] }[] }>("admin_team");
  const all = t.roles.find((r) => r.key === "super_admin")?.permissions ?? [];
  const form = (s?: any) => <ActionForm action={saveStaff} hidden={s ? { email: s.email } : {}} className="grid items-end gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto]">{s ? <p className="text-sm"><b>{s.display_name || s.email}</b><span className="block text-xs text-muted">{s.email}</span></p> : <Field label="Account email" name="email" type="email" required />}<Field label="Display name" name="name" defaultValue={s?.display_name} /><label><span className="label">Role</span><select name="role" className="input" defaultValue={s?.role_key ?? "fulfilment"}>{t.roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></label><label className="pb-3 text-xs"><input type="checkbox" name="active" defaultChecked={s?.is_active ?? true} /> Active</label><button className="btn">{s ? "Save" : "Add"}</button></ActionForm>;
  return (<><Title title="Staff, roles and security" sub="People register on the site first; then grant access here." />
    <section className="card space-y-4 p-4"><h2 className="text-lg">Staff</h2>{t.staff.map((s) => <div key={s.user_id} className="border-b border-cream pb-3">{form(s)}</div>)}<h3 className="!font-sans text-sm font-bold">Add a staff member</h3>{form()}</section>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">{[...t.roles.filter((r) => r.key !== "super_admin"), { key: "", name: "", permissions: [] as string[] }].map((r) => <ActionForm key={r.key || "new"} action={saveRole} hidden={r.key ? { key: r.key } : {}} className="card space-y-3 p-4"><h2 className="text-lg">{r.key ? r.name : "New role"}</h2>{!r.key && <Field label="Key (lowercase_with_underscores)" name="key" required />}<Field label="Name" name="name" defaultValue={r.name} required /><div className="grid grid-cols-2 gap-1">{all.map((p) => <label key={p} className="text-xs"><input type="checkbox" name="permissions" value={p} defaultChecked={r.permissions.includes(p)} /> {label(p.replace(".", " "))}</label>)}</div><button className="btn btn-sm">Save role</button></ActionForm>)}</div></>);
}
