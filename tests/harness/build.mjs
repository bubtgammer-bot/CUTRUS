// Bundles the REAL src/ pages for a browser, with shims in place of Next.js. See TESTING.md for what this does and does not prove.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
export const ROOT = path.resolve(import.meta.dirname, "../..");
const MODULES = [path.join(ROOT, "node_modules"), process.env.HARNESS_MODULES, "/opt/npm-tools/node_modules"].filter((d) => d && existsSync(d));
const need = createRequire(import.meta.url);
export const load = (name) => need(need.resolve(name, { paths: MODULES.map((m) => path.dirname(m)) }));

const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

export async function build(out) {
  mkdirSync(out, { recursive: true });
  const src = path.join(ROOT, "src"); const app = path.join(src, "app"); const files = walk(src);
  const rel = (f) => "@/" + path.relative(src, f).replace(/\.tsx?$/, "");
  const pages = files.filter((f) => f.startsWith(app) && f.endsWith("/page.tsx"));
  const routes = pages.map((p) => {
    const dir = path.dirname(p); const segs = path.relative(app, dir).split(path.sep).filter((s) => s && !s.startsWith("("));
    const layouts = []; for (let d = dir; d !== app; d = path.dirname(d)) { const l = path.join(d, "layout.tsx"); if (existsSync(l)) layouts.unshift(l); }
    return { pattern: "/" + segs.join("/"), page: p, layouts };
  }).sort((a, b) => (a.pattern.match(/\[/g)?.length ?? 0) - (b.pattern.match(/\[/g)?.length ?? 0));
  const tagged = files.filter((f) => /^\s*["']use (client|server)["']/.test(readFileSync(f, "utf8")));
  const ids = [...new Set(routes.flatMap((r) => [r.page, ...r.layouts]))];
  const entry = [`import { start } from "./runtime";`, ...ids.map((f, i) => `import * as r${i} from ${JSON.stringify(rel(f))};`),
    ...tagged.map((f, i) => `import * as t${i} from ${JSON.stringify(rel(f))};`),
    `import * as shim from "next/link";`,
    ...tagged.map((f, i) => `for (const v of Object.values(t${i})) if (typeof v === "function") (v as any).${/^\s*["']use client/.test(readFileSync(f, "utf8")) ? "$client" : "$action"} = true;`),
    `(shim.Link as any).$client = true;`,
    `start([${routes.map((r) => `{pattern:${JSON.stringify(r.pattern)},page:r${ids.indexOf(r.page)}.default,layouts:[${r.layouts.map((l) => `r${ids.indexOf(l)}.default`)}]}`)}]);`].join("\n");
  writeFileSync(path.join(import.meta.dirname, "_entry.tsx"), entry);
  const s = (f) => path.join(import.meta.dirname, "shims", f);
  const alias = { "next/link": s("next.tsx"), "next/navigation": s("next.tsx"), "next/headers": s("next.tsx"), "next/cache": s("next.tsx"), "next/dynamic": s("misc.tsx"), "next/font/google": s("misc.tsx"), "framer-motion": s("misc.tsx") };
  const result = await load("esbuild").build({
    entryPoints: [path.join(import.meta.dirname, "_entry.tsx")], bundle: true, outfile: path.join(out, "app.js"), jsx: "automatic", target: "es2022", sourcemap: false, minify: false,
    tsconfig: path.join(ROOT, "tsconfig.json"), nodePaths: MODULES, logLevel: "silent", loader: { ".css": "empty" }, define: { "process.env.NODE_ENV": '"development"' },
    banner: { js: 'globalThis.process={env:{NODE_ENV:"development",NEXT_PUBLIC_SUPABASE_URL:location.origin+"/supabase",NEXT_PUBLIC_SUPABASE_ANON_KEY:"anon",NEXT_PUBLIC_SITE_URL:location.origin}};' },
    plugins: [{ name: "alias", setup(b) { b.onResolve({ filter: /^(next\/|framer-motion$)/ }, (a) => (alias[a.path] ? { path: alias[a.path] } : undefined));
      b.onResolve({ filter: /^(three|@react-three)/ }, (a) => ({ path: a.path, namespace: "empty" })); b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "module.exports={}" })); } }],
  }).catch((e) => { throw new Error(e.errors?.map((x) => `${x.location?.file}:${x.location?.line} ${x.text}`).join("\n") || e.message); });
  const warnings = result.warnings.map((w) => `${w.location?.file}:${w.location?.line} ${w.text}`);

  // Tailwind, compiled from the project's own globals.css against class candidates found in src/.
  const twDir = path.dirname(need.resolve("tailwindcss/package.json", { paths: MODULES.map((m) => path.dirname(m)) }));
  const { compile } = await import(path.join(twDir, "dist/lib.mjs"));
  const compiler = await compile(readFileSync(path.join(app, "globals.css"), "utf8"), { base: app, loadStylesheet: async (id) => { const f = path.join(twDir, id === "tailwindcss" ? "index.css" : id.replace("tailwindcss/", "")); return { path: f, base: path.dirname(f), content: readFileSync(f, "utf8") }; } });
  const candidates = new Set(files.filter((f) => /\.tsx?$/.test(f)).flatMap((f) => readFileSync(f, "utf8").split(/[\s"'`<>]+|\$\{|\}(?=\s|"|`)/)));
  writeFileSync(path.join(out, "app.css"), compiler.build([...candidates]));
  return { routes: routes.map((r) => r.pattern), warnings };
}
