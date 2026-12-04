"use client";
import { useState } from "react";
import type { Division } from "@/lib/types";
export function AreaPicker({ locations }: { locations: Division[] }) {
  const [d, setD] = useState(""); const [s, setS] = useState("");
  const districts = locations.find((v) => String(v.id) === d)?.districts ?? [];
  const opts = (l: { id: number; name: string }[]) => [<option key="" value="">Select</option>, ...l.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)];
  return <>
    <label><span className="label">Division</span><select className="input" value={d} onChange={(e) => { setD(e.target.value); setS(""); }}>{opts(locations)}</select></label>
    <label><span className="label">District</span><select className="input" value={s} onChange={(e) => setS(e.target.value)}>{opts(districts)}</select></label>
    <label><span className="label">Upazila / Thana</span><select required name="upazila_id" className="input">{opts(districts.find((x) => String(x.id) === s)?.upazilas ?? [])}</select></label>
  </>;
}
