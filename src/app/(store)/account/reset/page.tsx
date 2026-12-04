"use client";
import { useEffect, useState } from "react";
import { ActionForm, Field } from "@/components/forms";
import { changePassword } from "@/actions/account";
export default function Reset() {
  const [t, setT] = useState("");
  useEffect(() => { setT(new URLSearchParams(location.hash.slice(1)).get("access_token") ?? ""); history.replaceState(null, "", location.pathname); }, []);
  return <div className="wrap max-w-sm pt-4 lg:pt-12"><h1 className="text-3xl">Choose a new password</h1>{t ? <ActionForm action={changePassword} hidden={{ recovery_token: t }} className="card mt-4 space-y-3 p-5"><Field label="New password" name="password" type="password" minLength={10} required /><button className="btn w-full">Update password</button></ActionForm> : <p className="mt-3 text-sm">Open this page from the link in your reset email.</p>}</div>;
}
