import { Title } from "@/components/admin/ui";
import { ActionForm, Field } from "@/components/forms";
import { changePassword } from "@/actions/account";
import { endOtherSessions, savePrefs } from "@/actions/admin";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Account and security" };
const KINDS = [["order", "New orders", "orders.manage"], ["payment", "Payments to verify", "payments.manage"], ["request", "Cancellation and return requests", "orders.manage"], ["stock", "Low and out of stock", "inventory.manage"], ["review", "Reviews to moderate", "content.manage"], ["support", "Support messages", "support.manage"]];

export default async function Security() {
  const me = await requireAdmin();
  return (
    <>
      <Title title="Account and security" sub={`${me.email} · ${me.role}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ActionForm action={changePassword} className="card space-y-3 p-4">
          <h2 className="text-lg">Change password</h2>
          <Field label="New password (10 characters or more)" name="password" type="password" minLength={10} required autoComplete="new-password" />
          <button className="btn">Update password</button>
        </ActionForm>
        <ActionForm action={savePrefs} className="card space-y-2 p-4">
          <h2 className="text-lg">My notifications</h2>
          <p className="text-xs text-muted">In-app alerts only. Only the types your role permits are listed.</p>
          {KINDS.filter((k) => me.permissions.includes(k[2])).map(([key, label]) => <label key={key} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" name="show" value={key} defaultChecked={!me.muted.includes(key)} />{label}</label>)}
          <button className="btn">Save preferences</button>
        </ActionForm>
        <ActionForm action={endOtherSessions} className="card space-y-3 p-4" confirm="Sign out every other device using this account?">
          <h2 className="text-lg">Sessions</h2>
          <p className="text-sm text-muted">Ends refresh access on your other devices. An already issued access token stays valid until it expires.</p>
          <button className="btn-light">Sign out other devices</button>
        </ActionForm>
      </div>
    </>
  );
}
