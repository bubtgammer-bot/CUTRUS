"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Action = (state: FormState, data: FormData) => Promise<FormState>;
export function ActionForm({ action, children, className, hidden = {}, confirm: question }: { action: Action; children: React.ReactNode; className?: string; hidden?: Record<string, string>; confirm?: string }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className={className} onSubmit={(e) => { if (question && !window.confirm(question)) e.preventDefault(); }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {/* Vertical spacing must sit on the fieldset: `space-y-*` cannot reach through `display: contents`. */}
      <fieldset disabled={pending} className={className?.match(/\bspace-y-\d+\b/)?.[0] ? `min-w-0 ${className.match(/\bspace-y-\d+\b/)![0]}` : "contents"}>{children}</fieldset>
      <p role="status" aria-live="polite" className={`text-xs font-medium ${state.message ? "mt-2" : "sr-only"} ${state.ok ? "text-sage" : "text-red-700"}`}>{pending ? "Working…" : state.message}</p>
    </form>
  );
}
export function Field({ label, name, type = "text", className = "", ...rest }: { label: string; name: string; type?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className={`block ${className}`}><span className="label">{label}</span><input className="input" name={name} type={type} {...rest} /></label>;
}
export function Area({ label, name, ...rest }: { label: string; name: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <label className="block"><span className="label">{label}</span><textarea className="input" name={name} rows={4} {...rest} /></label>;
}
