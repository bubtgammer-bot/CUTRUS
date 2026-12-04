// Serves the bundle and a tiny Supabase-compatible bridge (RPC, auth, storage) backed by REAL PostgreSQL. 127.0.0.1 only.
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./build.mjs";
export const PASSWORD = "preview-password-123";
const ENV = { ...process.env, PGHOST: process.env.PGHOST || "/tmp/cutrus-pg", PGPORT: process.env.PGPORT || "55432", PGUSER: "postgres" };
const SECRET = randomBytes(32);

export function sql(db, text) {
  return new Promise((ok, no) => {
    const p = execFile("psql", ["-qtAX", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose", "-d", db], { env: ENV, maxBuffer: 32e6 }, (e, out, err) => {
      if (!e) return ok(out.trim());
      const m = err.match(/ERROR:\s+([0-9A-Z]{5}):\s+(.*)/); no(Object.assign(new Error(m?.[2] ?? err), { code: m?.[1] }));
    });
    p.stdin.end(text);
  });
}
export const lit = (v) => v === null || v === undefined ? "null" : typeof v === "boolean" || typeof v === "number" ? String(v)
  : `'${(Array.isArray(v) ? `{${v.map((x) => `"${String(x).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)}}` : typeof v === "object" ? JSON.stringify(v) : String(v)).replace(/'/g, "''")}'`;
export async function call(db, fn, args = {}, user = null) {
  if (!/^[a-z_]+$/.test(fn) || !Object.keys(args).every((k) => /^[a-z_]+$/.test(k))) throw new Error("bad rpc");
  const role = user === "service" ? "service_role" : user ? "authenticated" : "anon";
  if (user === "service") user = null;
  const out = await sql(db, `set request.jwt.claims = ${lit(user ? JSON.stringify({ sub: user, role }) : "")}; set role ${role};\nselect to_jsonb(${fn}(${Object.entries(args).map(([k, v]) => `${k} => ${lit(v)}`)}));`);
  try { return out ? JSON.parse(out) : null; } catch { return null; }
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function jwt(sub) { const body = `${b64({ alg: "HS256" })}.${b64({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${body}.${createHmac("sha256", SECRET).update(body).digest("base64url")}`; }
export const SERVICE_KEY = "harness-service-key";
function subject(header = "") { if (header === `Bearer ${SERVICE_KEY}`) return "service"; const [h, p, s] = header.replace("Bearer ", "").split("."); if (!s || createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url") !== s) return null; return JSON.parse(Buffer.from(p, "base64url")).sub; }
const tokens = (sub) => ({ access_token: jwt(sub), refresh_token: sub, expires_in: 3600 });

export function serve(db, dist, port = 0) {
  const uploads = new Map();
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x"); const chunks = []; for await (const c of req) chunks.push(c); const raw = Buffer.concat(chunks);
    const send = (code, body, type = "application/json") => { res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
    try {
      if (url.pathname.startsWith("/supabase/rest/v1/rpc/")) {
        try { return send(200, JSON.stringify(await call(db, url.pathname.split("/").pop(), JSON.parse(raw.toString() || "{}"), subject(req.headers.authorization)))); }
        catch (e) { return send(400, { code: e.code, message: e.message }); }
      }
      if (url.pathname.startsWith("/supabase/auth/v1/")) {
        const op = url.pathname.split("/").pop(); const body = JSON.parse(raw.toString() || "{}");
        if (op === "token") {
          if (url.searchParams.get("grant_type") === "refresh_token") return send(200, tokens(body.refresh_token));
          const id = await sql(db, `select id from auth.users where email=${lit(body.email)}`);
          return id && body.password === PASSWORD ? send(200, tokens(id)) : send(400, { error_description: "Invalid login credentials" });
        }
        if (op === "signup") return send(200, tokens(await sql(db, `insert into auth.users(email,raw_user_meta_data) values (${lit(body.email)},${lit(body.data)}) returning id`)));
        return send(200, {});
      }
      if (url.pathname.startsWith("/supabase/storage/v1/object/")) {
        const key = url.pathname.replace(/.*\/media\//, "");
        if (req.method === "POST") { if (!subject(req.headers.authorization)) return send(403, {}); uploads.set(key, [raw, req.headers["content-type"]]); return send(200, {}); }
        const u = uploads.get(key); return u ? send(200, u[0], u[1]) : send(404, {});
      }
      const types = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".html": "text/html" };
      for (const base of [dist, path.join(ROOT, "public")]) {
        const f = path.join(base, path.normalize(url.pathname));
        if (f.startsWith(base) && existsSync(f) && statSync(f).isFile()) return send(200, readFileSync(f), types[path.extname(f)] || "application/octet-stream");
      }
      send(200, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CUTRUS preview</title><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>', "text/html");
    } catch (e) { console.error(e); send(500, { message: "harness error" }); }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok({ server, url: `http://127.0.0.1:${server.address().port}` })));
}
