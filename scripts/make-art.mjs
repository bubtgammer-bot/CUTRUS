// Regenerates CUTRUS's original vector artwork (public/art) and, if `sharp` is installed, PNG app icons.
// Usage: node scripts/make-art.mjs
import { writeFileSync, mkdirSync } from "node:fs";
const out = new URL("../public/", import.meta.url);
mkdirSync(new URL("art/", out), { recursive: true }); mkdirSync(new URL("icons/", out), { recursive: true });

const G = (id, stops, h = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const glass = (id, base, dark, light) => G(id, [[0, dark], [0.18, light], [0.45, base], [0.82, base], [1, dark]]);
const defs = `<defs>${glass("rose", "#eab8ad", "#c98b82", "#fbe3dc")}${glass("blush", "#f4d3c8", "#d9a89c", "#fff0ea")}${glass("gold", "#d8b178", "#9a7445", "#fbeac6")}
${glass("wine", "#7a2540", "#451022", "#a9546d")}${glass("cream", "#f6e9dc", "#d6c0ab", "#fffaf4")}${glass("amber", "#e2b46a", "#a8762f", "#fae3ac")}${glass("lilac", "#c9c2dd", "#9890b5", "#ece8f7")}
${glass("ink", "#2b2327", "#0f0b0d", "#5c5055")}${G("peach", [[0, "#fdeee8"], [1, "#f2d0c5"]])}${G("deep", [[0, "#7a2540"], [1, "#3a0f22"]])}
<radialGradient id="shadow"><stop offset="0" stop-color="#7a3b30" stop-opacity=".30"/><stop offset="1" stop-color="#7a3b30" stop-opacity="0"/></radialGradient></defs>`;
const rect = (x, y, w, h, r, f, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f.startsWith("#") ? f : `url(#${f})`}" ${extra}/>`;
const text = (x, y, s, t, c = "#6b4a45", ls = 2) => `<text x="${x}" y="${y}" font-family="'Bodoni Moda','Libre Bodoni',Georgia,serif" font-size="${s}" letter-spacing="${ls}" text-anchor="middle" fill="${c}">${t}</text>`;
const shade = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.14}" fill="url(#shadow)"/>`;
const shine = (x, y, w, h) => rect(x, y, w, h, w / 2, "#ffffff", 'opacity=".45"');

// Products are drawn standing on y=0, centred on x=0.
const P = {
  serum: (c = "amber") => rect(-38, -138, 76, 138, 17, c) + rect(-24, -156, 48, 22, 4, "gold") + rect(-17, -178, 34, 24, 3, "ink") + rect(-9, -208, 18, 34, 9, "ink") + rect(-30, -98, 60, 66, 3, "#fdf6ef", 'opacity=".92"') + text(0, -72, 13, "CUTRUS") + text(0, -55, 7, "RADIANCE SERUM", "#8a6a63", 1) + shine(-29, -130, 6, 112),
  jar: (c = "lilac") => rect(-68, -76, 136, 76, 18, c) + rect(-71, -106, 142, 34, 9, "gold") + text(0, -42, 15, "CUTRUS") + text(0, -24, 8, "DAY CREAM", "#6b5b6e", 1.5) + shine(-56, -68, 7, 56),
  lipstick: () => rect(-25, -78, 50, 78, 5, "ink") + rect(-27, -90, 54, 15, 2, "gold") + rect(-20, -124, 40, 36, 2, "gold") + `<path d="M-16 -124V-170Q-16 -182 -6 -188L16 -200V-124Z" fill="url(#wine)"/>` + shine(-17, -72, 5, 62),
  perfume: (c = "blush") => rect(-62, -126, 124, 126, 22, c) + rect(-17, -142, 34, 18, 2, "gold") + `<circle cx="0" cy="-163" r="25" fill="url(#gold)"/>` + rect(-38, -90, 76, 54, 3, "#fdf6ef", 'opacity=".9"') + text(0, -63, 15, "ROSE") + text(0, -48, 6.5, "EAU DE PARFUM", "#8a6a63", 1) + shine(-51, -112, 8, 92),
  tube: (c = "rose") => `<path d="M-30 -30L-42 -218H42L30 -30Z" fill="url(#${c})"/>` + rect(-34, -32, 68, 32, 4, "gold") + text(0, -142, 14, "CUTRUS") + text(0, -123, 8, "FACE CREAM", "#6b4a45", 1.5),
  pump: (c = "cream") => rect(-40, -148, 80, 148, 22, c) + rect(-15, -164, 30, 18, 3, "gold") + rect(-5, -188, 10, 26, 2, "gold") + rect(-9, -202, 50, 16, 6, "gold") + text(0, -82, 13, "CUTRUS") + text(0, -64, 7, "HAIR RITUAL", "#8a6a63", 1.5) + shine(-30, -136, 7, 118),
  brush: () => rect(-9, -100, 18, 100, 9, "wine") + rect(-13, -128, 26, 32, 3, "gold") + `<path d="M-13 -127C-34 -160 -26 -200 0 -208C26 -200 34 -160 13 -127Z" fill="url(#ink)"/>`,
  bag: () => `<path d="M-34 -126C-34 -190 34 -190 34 -126" fill="none" stroke="url(#gold)" stroke-width="9"/>` + `<path d="M-72 0L-62 -130H62L72 0Z" fill="url(#wine)"/>` + `<circle cx="0" cy="-98" r="9" fill="url(#gold)"/>` + text(0, -46, 15, "CUTRUS", "#f6ded8", 4),
  candle: () => rect(-55, -104, 110, 104, 12, "cream") + `<ellipse cx="0" cy="-104" rx="55" ry="9" fill="#ead9c8"/>` + rect(-1.5, -124, 3, 20, 1, "ink") + `<path d="M0 -164C18 -142 12 -124 0 -122C-12 -124 -18 -142 0 -164Z" fill="#f2b45a"/>` + text(0, -50, 14, "CUTRUS") + text(0, -32, 7, "HOME CANDLE", "#8a6a63", 1.5),
  compact: () => `<circle cx="0" cy="-66" r="66" fill="url(#gold)"/><circle cx="0" cy="-66" r="50" fill="#e8b39b"/><circle cx="-12" cy="-78" r="22" fill="#fff" opacity=".18"/>`,
};
const at = (name, x, y, s = 1, ...a) => shade(x, y + 2, 68 * s) + `<g transform="translate(${x} ${y}) scale(${s})">${P[name](...a)}</g>`;
const rose = (x, y, r) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse transform="rotate(${a})" cx="0" cy="${-r * 0.55}" rx="${r * 0.55}" ry="${r * 0.62}" fill="#f3c9c0" opacity=".85"/>`).join("")}<circle r="${r * 0.46}" fill="#e9ada5"/><path d="M${-r * 0.22} 0a${r * 0.22} ${r * 0.22} 0 1 1 ${r * 0.3} ${r * 0.18}" fill="none" stroke="#c9807a" stroke-width="2"/></g>`;
const svg = (w, h, body, bg = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs}${bg}${body}</svg>`;
const save = (name, s) => writeFileSync(new URL(`art/${name}.svg`, out), s);

// Single objects (transparent, used for category circles)
for (const n of ["serum", "jar", "lipstick", "perfume", "tube", "pump", "brush", "bag", "candle"]) save(n, svg(240, 240, at(n, 120, 224)));
// Product photography stand-ins (soft studio background)
const studio = (body) => svg(350, 400, `<rect x="62" y="332" width="226" height="22" rx="6" fill="#f3ddd3"/>` + body, rect(0, 0, 350, 400, 0, "peach"));
const items = { "p-serum": at("serum", 175, 334, 1.25), "p-serum-rose": at("serum", 175, 334, 1.25, "rose"), "p-jar": at("jar", 175, 334, 1.45), "p-jar-cream": at("jar", 175, 334, 1.45, "cream"),
  "p-lipstick": `<path d="M60 300C110 250 150 330 210 285S300 270 280 315S170 345 110 335S45 320 60 300Z" fill="#b13c52" opacity=".85"/>` + at("lipstick", 175, 330, 1.35), "p-foundation": at("serum", 175, 334, 1.2, "blush"),
  "p-perfume": at("perfume", 175, 334, 1.4), "p-perfume-amber": at("perfume", 175, 334, 1.4, "amber"), "p-tube": at("tube", 175, 334, 1.25), "p-pump": at("pump", 175, 334, 1.35), "p-brush": at("brush", 135, 334, 1.35) + at("brush", 220, 334, 1.05),
  "p-bag": at("bag", 175, 334, 1.45), "p-candle": at("candle", 175, 334, 1.45), "p-compact": at("compact", 175, 320, 1.5) };
for (const [n, b] of Object.entries(items)) save(n, studio(b));
const plinth = `<path d="M190 392Q200 370 250 368H590Q615 372 620 392V440H190Z" fill="#f7e3da"/>`;
save("hero", svg(450, 440, rose(398, 372, 52) + rose(52, 395, 40) + rose(424, 250, 28) + `<path d="M30 412Q40 392 90 388H400Q425 392 430 412V440H30Z" fill="#f7e3da"/>` + at("serum", 105, 392, 1.15, "rose") + at("tube", 205, 390, 1.5) + at("perfume", 320, 392, 1.4) + at("jar", 232, 428, 1.02, "cream")));
save("hero-2", svg(620, 400, rose(230, 340, 54) + rose(570, 120, 40) + plinth + at("perfume", 320, 374, 1.2, "amber") + at("perfume", 475, 380, 1.75) + rose(580, 350, 56)));
save("promo", svg(620, 280, rose(150, 270, 50) + `<g transform="rotate(-16 330 140)">${rect(235, 40, 190, 118, 14, "gold")}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${250 + (i % 3) * 56}" y="${54 + Math.floor(i / 3) * 49}" width="48" height="41" rx="6" fill="${["#e9b8a4", "#c98a74", "#a45f52", "#f0cdbc", "#bd7b6e", "#7a2540"][i]}"/>`).join("")}</g>` + `<g transform="rotate(38 250 200)">${at("brush", 235, 275, 0.95)}</g>` + `<g transform="rotate(-42 450 190)">${at("brush", 470, 270, 1.05)}</g>` + at("compact", 365, 262, 0.72) + `<g transform="rotate(26 540 150)">${at("lipstick", 545, 225, 0.8)}</g>`));
save("editorial", svg(600, 500, rose(110, 420, 60) + at("pump", 190, 430, 1.35) + at("candle", 430, 436, 1.25) + at("jar", 315, 456, 0.95) + rose(505, 150, 48), rect(0, 0, 600, 500, 0, "deep")));
save("offer", svg(240, 240, `<g transform="rotate(-18 120 120)"><path d="M55 72H150L198 120L150 168H55Q42 168 42 155V85Q42 72 55 72Z" fill="url(#rose)"/><circle cx="165" cy="120" r="9" fill="#fff"/>${text(98, 140, 58, "%", "#7a2540", 0)}</g>`));

const icon = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs}<rect width="512" height="512" rx="${pad ? 0 : 112}" fill="url(#deep)"/><text x="256" y="${pad ? 344 : 366}" font-family="'Bodoni Moda','Libre Bodoni',Georgia,serif" font-size="${pad ? 270 : 330}" text-anchor="middle" fill="#f6ded8">C</text><circle cx="256" cy="${pad ? 392 : 430}" r="9" fill="#c8a472"/></svg>`;
writeFileSync(new URL("icons/icon.svg", out), icon(false));
try {
  const sharp = (await import(process.env.SHARP_PATH || "sharp")).default;
  for (const [name, size, pad] of [["icon-192", 192, false], ["icon-512", 512, false], ["maskable-512", 512, true]]) await sharp(Buffer.from(icon(pad))).resize(size, size).png().toFile(new URL(`icons/${name}.png`, out).pathname);
} catch (e) { console.warn("PNG icons not regenerated (sharp unavailable):", e.message); }
console.log("artwork written");
