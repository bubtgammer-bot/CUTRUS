// Cells beginning with = + - @ are prefixed so spreadsheets never execute customer-supplied text.
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cell = (v: unknown) => { let s = v === null || v === undefined ? "" : String(v); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const keys = Object.keys(rows[0]);
  return [keys.map(cell).join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\r\n");
}
