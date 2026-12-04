"use client";
import { useState } from "react";
import { ActionForm } from "@/components/forms";
import { addToCart } from "@/actions/shop";
import { discount, taka } from "@/lib/format";
import type { Variant } from "@/lib/types";

export function BuyBox({ variants }: { variants: Variant[] }) {
  const [id, setId] = useState((variants.find((v) => v.available > 0) ?? variants[0])?.id);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === id) ?? variants[0];
  if (!v) return <p className="mt-4 text-sm">Currently unavailable.</p>;
  const colors = [...new Set(variants.map((x) => x.color).filter(Boolean))];
  const sizes = [...new Set(variants.map((x) => x.size).filter(Boolean))];
  const choose = (k: "color" | "size", val: string) => { const other = k === "color" ? "size" : "color"; const n = variants.find((x) => x[k] === val && x[other] === v[other]) ?? variants.find((x) => x[k] === val); if (n) { setId(n.id); setQty(1); } };
  const chip = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm ${on ? "border-wine bg-wine text-white" : "border-beige bg-white"}`;
  const max = Math.min(20, v.available);
  const off = discount(v.price, v.regular_price);
  return (
    <div className="mt-4">
      <p className="flex items-baseline gap-3"><span className="text-3xl font-bold">{taka(v.price)}</span>{off > 0 && <><s className="text-muted">{taka(v.regular_price)}</s><span className="pill bg-blush text-wine">Save {off}%</span></>}</p>
      {colors.length > 0 && <fieldset className="mt-4"><legend className="label">Colour: {v.color}</legend><div className="flex flex-wrap gap-2">{colors.map((c) => <button type="button" key={c} onClick={() => choose("color", c)} aria-pressed={v.color === c} className={chip(v.color === c)}><span className="mr-2 inline-block size-3 rounded-full border border-white/60 align-middle" style={{ background: variants.find((x) => x.color === c)?.color_hex ?? "#c9b8b0" }} />{c}</button>)}</div></fieldset>}
      {sizes.length > 0 && <fieldset className="mt-4"><legend className="label">Size</legend><div className="flex flex-wrap gap-2">{sizes.map((s) => <button type="button" key={s} onClick={() => choose("size", s)} aria-pressed={v.size === s} className={chip(v.size === s)}>{s}</button>)}</div></fieldset>}
      <p className={`mt-4 text-sm font-semibold ${v.available > 0 ? "text-sage" : "text-red-700"}`}>{v.available <= 0 ? "Out of stock" : v.available <= 5 ? `Only ${v.available} left` : "In stock"} <span className="ml-2 font-normal text-muted">SKU {v.sku}</span></p>
      <ActionForm action={addToCart} hidden={{ variant: v.id, quantity: String(qty) }} className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-beige bg-white"><button type="button" aria-label="Less" className="size-11" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><output className="w-6 text-center text-sm font-bold">{qty}</output><button type="button" aria-label="More" className="size-11" onClick={() => setQty(Math.min(max, qty + 1))}>+</button></div>
          <button className="btn flex-1" disabled={v.available <= 0}>Add to bag</button>
          <button className="btn-light w-full sm:w-auto" name="intent" value="buy" disabled={v.available <= 0}>Buy now</button>
        </div>
      </ActionForm>
    </div>
  );
}
