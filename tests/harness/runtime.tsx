// Resolves server components the way React Server Components would, then renders client components with real React.
import { Component, cloneElement, createElement, Fragment, isValidElement } from "react";
import { createRoot } from "react-dom/client";
import { Signal } from "./shims/next";
type Route = { pattern: string; page: any; layouts: any[] };
const violations: string[] = ((window as any).__violations = []);

async function resolve(node: any): Promise<any> {
  if (Array.isArray(node)) { const out = await Promise.all(node.map(resolve)); return out.map((c, i) => (isValidElement(c) && c.key == null ? cloneElement(c, { key: "i" + i }) : c)); }
  if (!isValidElement(node)) return node;
  const type: any = node.type; const props: any = node.props;
  const server = typeof type === "function" && !type.$client && !(type.prototype instanceof Component);
  if (server) { const out = await resolve(await type(props)); return createElement(Fragment, node.key == null ? {} : { key: node.key }, out); }
  if (typeof type === "function" && type.$client) for (const [k, v] of Object.entries(props)) if (typeof v === "function" && !(v as any).$action) violations.push(`${type.name} receives a plain function prop "${k}" from a server component`);
  const next: any = {};
  for (const [k, v] of Object.entries(props)) if (isValidElement(v) || (Array.isArray(v) && v.some(isValidElement))) next[k] = await resolve(v);
  return Object.keys(next).length ? cloneElement(node, next) : node;
}

class Boundary extends Component<{ children: any }, { e: any }> {
  state = { e: null as any };
  static getDerivedStateFromError(e: any) { return { e }; }
  render() { const e = this.state.e; if (!e) return this.props.children; if (e instanceof Signal) return null; (window as any).__error = String(e.stack || e); return <pre style={{ padding: 20 }}>{String(e.message)}</pre>; }
}

export function start(routes: Route[]) {
  const root = createRoot(document.getElementById("root")!);
  const path = location.pathname.replace(/(.)\/$/, "$1");
  const match = routes.map((r) => { const names: string[] = []; const re = new RegExp("^" + r.pattern.replace(/\[(\w+)\]/g, (_, n) => (names.push(n), "([^/]+)")) + "$"); const m = path.match(re); return m && { r, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) }; }).find(Boolean);
  let version = 0;
  async function draw() {
    const mine = ++version;
    try {
      if (!match) throw new Signal("notFound");
      const searchParams: Record<string, string> = Object.fromEntries(new URLSearchParams(location.search));
      let tree: any = await resolve(createElement(match.r.page, { params: Promise.resolve(match.params), searchParams: Promise.resolve(searchParams) }));
      for (const layout of [...match.r.layouts].reverse()) tree = await resolve(createElement(layout, { children: tree }));
      if (mine !== version) return;
      root.render(<Boundary>{tree}</Boundary>);
      (window as any).__ready = true;
    } catch (e: any) {
      if (e instanceof Signal && e.kind === "redirect") return;
      if (!(e instanceof Signal)) (window as any).__error = String(e.stack || e);
      root.render(<h1 style={{ padding: 40 }}>{e instanceof Signal ? "Page not found" : String(e.message)}</h1>); (window as any).__ready = true;
    }
  }
  addEventListener("revalidate", () => void draw());
  void draw();
}
