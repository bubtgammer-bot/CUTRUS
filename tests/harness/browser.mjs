import { load } from "./build.mjs";
import { PASSWORD } from "./server.mjs";
export async function open(url, { width = 390, height = 844, scale = 1 } = {}) {
  const browser = await load("playwright").chromium.launch();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 });
  const page = await context.newPage(); const problems = [];
  page.setDefaultTimeout(10000); page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => { if (!/^(Error: )?(redirect|notFound)/.test(e.message) && !e.message.startsWith("redirect ")) problems.push(`${page.url()} pageerror ${e.message}`); });
  page.on("console", (m) => { if (m.type() === "error" && !/status of 4|redirect |3D scene|Boundary/.test(m.text())) problems.push(`${page.url()} console ${m.text().slice(0, 100)} ${m.args().slice(1, 3).map(String).join(" ").slice(0, 200)}`); });
  const go = async (p) => { await page.goto(url + p); await page.waitForFunction(() => window.__ready, null, { timeout: 20000 }); await page.waitForLoadState("networkidle");
    const bad = await page.evaluate(() => ({ e: window.__error, v: window.__violations })); if (bad.e) problems.push(`${p} ${bad.e.slice(0, 400)}`); for (const v of new Set(bad.v)) problems.push(`${p} RSC: ${v}`); };
  const login = async (email = "owner@cutrus.test", at = "/admin/login") => { await go(at); await page.fill('input[name="email"]', email); await page.fill('input[name="password"]', PASSWORD); await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("/login")), page.press('input[name="password"]', "Enter")]); await page.waitForFunction(() => window.__ready); };
  return { browser, context, page, problems, go, login };
}
export const overflow = (page) => page.evaluate(() => { const w = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= w + 1) return []; return [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 2 && !e.closest(".no-bar,.overflow-x-auto")).slice(0, 4).map((e) => `${e.tagName}.${String(e.className).slice(0, 60)} ${Math.round(e.getBoundingClientRect().right)}`); });
