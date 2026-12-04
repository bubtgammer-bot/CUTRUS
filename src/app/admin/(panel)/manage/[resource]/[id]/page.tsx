import Link from "next/link";
import { notFound } from "next/navigation";
import { Title } from "@/components/admin/ui";
import { ActionForm } from "@/components/forms";
import { deleteResource, saveResource } from "@/actions/admin";
import { api, requireAdmin } from "@/lib/session";
import { resources, type Field } from "@/lib/resources";

const local = (v: string) => new Date(new Date(v).getTime() + 6 * 3600e3).toISOString().slice(0, 16);
export default async function Record({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params; const def = resources[resource];
  if (!def) notFound();
  await requireAdmin(def.perm);
  const isNew = id === "new";
  if (isNew && def.create === false) notFound();
  const [row, options] = await Promise.all([isNew ? Promise.resolve({} as any) : api<any>("admin_get", { p_resource: resource, p_id: decodeURIComponent(id) }), api<Record<string, [number, string][]>>("admin_options")]);
  if (!row) notFound();
  const control = (f: Field) => {
    const v = row[f.name] ?? "";
    const common = { name: f.name, disabled: f.readOnly, required: f.required, className: "input" };
    if (f.type === "bool") return <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={f.name} defaultChecked={isNew ? ["is_active", "is_visible", "is_published", "cod_allowed"].includes(f.name) : !!v} className="size-4" />{f.label}</label>;
    return <label className="block"><span className="label">{f.label}{f.required && " *"}</span>
      {f.type === "textarea" ? <textarea {...common} rows={f.name === "body" ? 12 : 4} defaultValue={v} />
        : f.type === "select" ? <select {...common} defaultValue={String(v)}><option value="">—</option>{(f.from ? options[f.from] ?? [] : f.options ?? []).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        : f.type === "datetime" ? <input {...common} type="datetime-local" defaultValue={v ? local(v) : ""} />
        : f.type === "image" ? <>{v && <img src={v} alt="" className="mb-2 h-24 rounded-xl bg-cream object-contain" />}<input {...common} defaultValue={v} placeholder="/art/… or https://…" /><input type="file" name={`${f.name}_file`} accept="image/jpeg,image/png,image/webp,image/avif" aria-label={`Upload ${f.label}`} className="mt-2 text-xs" /></>
        : <input {...common} type={f.type === "number" ? "number" : "text"} step="any" defaultValue={v} />}
      {f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}</label>;
  };
  const key = isNew ? "" : decodeURIComponent(id);
  return (<><Title title={isNew ? `New: ${def.title}` : String(row[def.titleKey])} sub={def.title}><Link href={`/admin/manage/${resource}`} className="btn-light btn-sm">Back</Link></Title>
    <div className="max-w-2xl">
      {resource === "support" && <p className="mb-3 flex gap-2">{row.email && <a className="btn btn-sm" href={`mailto:${row.email}?subject=${encodeURIComponent("Re: " + row.subject)}`}>Reply by email</a>}{row.phone && <a className="btn-light btn-sm" href={`tel:${row.phone}`}>Call</a>}</p>}
      <ActionForm action={saveResource} hidden={{ _resource: resource, _id: key }} className="card grid gap-3 p-5">{def.fields.map((f) => <div key={f.name}>{control(f)}</div>)}<button className="btn">Save</button></ActionForm>
      {!isNew && def.remove !== false && <ActionForm action={deleteResource} hidden={{ _resource: resource, _id: key }} confirm="Delete permanently?" className="mt-3"><button className="text-sm text-red-700 underline">Delete this record</button></ActionForm>}
    </div></>);
}
