import { ActionForm, Field } from "@/components/forms";
import { forgotPassword } from "@/actions/account";
export const metadata = { title: "Reset password" };
export default function Forgot() {
  return <div className="wrap max-w-sm pt-4 lg:pt-12"><h1 className="text-3xl">Reset password</h1><ActionForm action={forgotPassword} className="card mt-4 space-y-3 p-5"><Field label="Email" name="email" type="email" required /><button className="btn w-full">Send reset link</button></ActionForm></div>;
}
