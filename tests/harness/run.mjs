// node tests/harness/run.mjs [preview|shots] — preview serves the app on http://127.0.0.1:4321
import path from "node:path";
import { tmpdir } from "node:os";
import { build } from "./build.mjs";
import { PASSWORD, serve } from "./server.mjs";
import { seed } from "./fixtures.mjs";

const mode = process.argv[2] || "preview";
if (mode === "test") { await import("./e2e.mjs"); }
else {
  const dist = path.join(tmpdir(), "cutrus-harness");
  await build(dist);
  await seed("cutrus_preview");
  const { url } = await serve("cutrus_preview", dist, 4321);
  console.log(`Offline preview (DEMO DATA, not Next.js): ${url}\nAdmin: ${url}/admin/login  owner@cutrus.test / ${PASSWORD}`);
}
