// Old India's painted cloth: the lotus pond the desk is laid on, and the
// border woven round it. Our own drawings, after the lotus-pond pichwais.
//
// Usage: node docs/themes/indian/cloth.mjs
// Writes pond, border, toran and bundles .svg in public/themes/pichwai/.

import { writeFileSync } from "node:fs";

const f = (n) => Math.round(n * 10) / 10;


const petal = (h, w, rot) =>
  `<path transform="rotate(${f(rot)})" d="M0 0C${f(w)} ${f(-h * 0.25)} ${f(w * 0.75)} ${f(-h * 0.78)} 0 ${f(-h)}C${f(-w * 0.75)} ${f(-h * 0.78)} ${f(-w)} ${f(-h * 0.25)} 0 0Z"/>`;

/** An open lotus from the side: three rows of petals, palest in front. */
function lotus(x, y, s, rot = 0) {
  const row = (angles, h, w, fill) =>
    `<g fill="${fill}">${angles.map((a) => petal(h * s, w * s, a)).join("")}</g>`;
  return (
    `<g transform="translate(${x} ${y}) rotate(${rot})" stroke="#7c2f48" stroke-width="${f(0.9 * Math.sqrt(s))}" stroke-linejoin="round">` +
    row([-78, 78, -52, 52, -26, 26], 30, 9, "#b8566f") +
    row([-64, 64, -38, 38, -12, 12], 29, 9, "#d98a9b") +
    row([-46, 46, -22, 22, 0], 25, 9, "#f0c4c6") +
    `</g>`
  );
}

const bud = (x, y, s, rot) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})" stroke="#7c2f48" stroke-width=".9">` +
  `<path d="M0 0Q${6 * s} ${22 * s} ${-3 * s} ${52 * s}" fill="none" stroke="#6f8c58" stroke-width="1.6"/>` +
  `<g fill="#c9677f">${petal(24 * s, 7 * s, -14)}${petal(24 * s, 7 * s, 14)}</g><g fill="#e6a5af">${petal(27 * s, 7 * s, 0)}</g></g>`;

/** A lotus leaf from above: a disc with its notch and veins. */
function pad(x, y, r, rot, fill) {
  const veins = Array.from({ length: 13 }, (_, i) => {
    const a = 0.4 + (i / 12) * (Math.PI * 2 - 0.8);
    return `M0 0Q${f(Math.cos(a + 0.12) * r * 0.5)} ${f(Math.sin(a + 0.12) * r * 0.5)} ${f(Math.cos(a) * r * 0.92)} ${f(Math.sin(a) * r * 0.92)}`;
  }).join("");
  const c = f(r * Math.cos(0.22));
  const d = f(r * Math.sin(0.22));
  return (
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .82)"><path d="M0 0L${c} ${-d}A${r} ${r} 0 1 0 ${c} ${d}Z" fill="${fill}" stroke="#8fa872" stroke-width="1.1"/>` +
    `<path d="${veins}" fill="none" stroke="#8fa872" stroke-width=".8" opacity=".6"/></g>`
  );
}

const W = 640;
const H = 560;
const things = [
  pad(90, 110, 52, 20, "#2f5a41"), pad(170, 150, 34, 160, "#274d39"), pad(330, 70, 44, 80, "#2a5440"),
  pad(520, 140, 60, 200, "#2f5a41"), pad(440, 190, 32, 30, "#356148"), pad(250, 300, 58, 310, "#2a5440"),
  pad(70, 370, 46, 120, "#356148"), pad(600, 350, 38, 60, "#274d39"), pad(420, 400, 54, 240, "#2f5a41"),
  pad(180, 480, 48, 10, "#274d39"), pad(330, 500, 30, 190, "#356148"), pad(560, 490, 50, 140, "#2a5440"),
  lotus(130, 100, 1.15, -6), lotus(500, 130, 1.35, 5), lotus(275, 290, 1.25, -3),
  lotus(60, 365, 0.9, 8), lotus(440, 392, 1.05, 4), lotus(570, 480, 1.2, -8), lotus(205, 475, 0.95, 6),
  bud(350, 50, 0.9, 10), bud(395, 250, 1, -12), bud(620, 270, 0.8, 8), bud(120, 250, 0.9, -8), bud(350, 440, 0.8, 14),
].join("");
// Everything again past each edge, so a lotus cut by one side of the tile
// carries on at the other.
const around = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => `<use href="#t" x="${i * W}" y="${j * H}"/>`)).join("");
let ripples = "";
for (let y = 14; y < H; y += 28)
  for (let x = ((y / 14) % 4) * 16; x < W; x += 64) ripples += `M${x} ${y}q8 -5 16 0t16 0`;

writeFileSync(
  "public/themes/pichwai/pond.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><g id="t">${things}</g></defs>` +
    `<rect width="${W}" height="${H}" fill="#19372d"/><path d="${ripples}" fill="none" stroke="#3b6653" stroke-width="1" opacity=".55"/>${around}</svg>\n`,
);

// The border, as a square frame for border-image: 56 deep, two motifs a side.
const B = 56;
const M = 84;
const S = B * 2 + M * 2;
const motif =
  `<g transform="translate(42 43)">${lotus(0, 0, 0.82)}</g>` +
  [0, 84]
    .map(
      (x) =>
        `<g transform="translate(${x} 29)" fill="#3f6b4c" stroke="#e3b552" stroke-width=".9">${[0, 90, 180, 270].map((a) => petal(14, 5, a)).join("")}<circle r="3" fill="#e3b552" stroke="none"/></g>`,
    )
    .join("") +
  `<path d="M14 46Q8 34 18 28M70 46Q76 34 66 28" fill="none" stroke="#7fa06a" stroke-width="1.6"/>`;
const lines = (len) =>
  `<rect width="${len}" height="${B}" fill="#8c2a26"/><rect width="${len}" height="4" fill="#e3b552"/><rect y="6.5" width="${len}" height="1.3" fill="#e3b552"/>` +
  `<rect y="50" width="${len}" height="3" fill="#e3b552"/><rect y="53" width="${len}" height="3" fill="#24443a"/>`;
const side = `<g id="s">${lines(M * 2)}<svg width="${M * 2}" height="${B}">${motif}<g transform="translate(${M} 0)">${motif}</g></svg></g>`;
const corner =
  `<g id="c"><rect width="${B}" height="${B}" fill="#24443a"/><path d="M0 0H${B}V4H4V${B}H0Z" fill="#e3b552"/>` +
  `<g transform="translate(29 29)" stroke="#e3b552" stroke-width="1"><g fill="#8c2a26">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => petal(21, 7, a)).join("")}</g>` +
  `<g fill="#d98a9b">${[22, 67, 112, 157, 202, 247, 292, 337].map((a) => petal(14, 5, a)).join("")}</g><circle r="4" fill="#e3b552"/></g></g>`;
writeFileSync(
  "public/themes/pichwai/border.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><defs>${side}${corner}</defs>` +
    `<use href="#s" x="${B}"/><use href="#s" transform="translate(${S} ${B}) rotate(90)"/>` +
    `<use href="#s" transform="translate(${S - B} ${S}) rotate(180)"/><use href="#s" transform="translate(0 ${S - B}) rotate(-90)"/>` +
    [0, 90, 180, 270].map((a) => `<use href="#c" transform="rotate(${a} ${S / 2} ${S / 2})"/>`).join("") +
    `</svg>\n`,
);

// A toran: the string of marigolds and mango leaves over a doorway.
const marigold = (x, y, r, c) =>
  `<g transform="translate(${x} ${y})">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => `<circle cx="${f(Math.cos((a * Math.PI) / 180) * r * 0.72)}" cy="${f(Math.sin((a * Math.PI) / 180) * r * 0.72)}" r="${f(r * 0.36)}" fill="${c}" stroke="#a8480c" stroke-width=".5"/>`).join("")}<circle r="${f(r * 0.6)}" fill="${c}"/><circle r="${f(r * 0.3)}" fill="#c85a10" opacity=".7"/></g>`;
const leaf = (x, rot, h, c) =>
  `<g transform="translate(${x} 13) rotate(${180 + rot})"><g fill="${c}" stroke="#1d3a20" stroke-width=".8">${petal(h, 8, 0)}</g><path d="M0 -3V${-h + 5}" stroke="#9ab86a" stroke-width=".9"/></g>`;
const toran = [
  leaf(12, 5, 46, "#3c6b34"), leaf(28, -4, 50, "#4d7d3c"), leaf(44, 3, 45, "#386330"), leaf(60, -5, 49, "#477638"),
  `<path d="M0 10H120" stroke="#7c4a1c" stroke-width="3"/>`,
  ...[6, 20, 34, 48, 62, 76, 90, 104, 118].map((x, i) => marigold(x, 10, 8.5, i % 2 ? "#f2a51c" : "#ee7d16")),
  ...[24, 37, 50].map((y, i) => marigold(90, y, 8 - i, i % 2 ? "#ee7d16" : "#f2a51c")),
  `<path d="M90 56v9" stroke="#8c2a26" stroke-width="3"/>`,
].join("");
writeFileSync("public/themes/pichwai/toran.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="66" viewBox="6 0 112 66">${toran}</svg>\n`);

// Old papers tied up in cloth, as they are kept on a record-room shelf.
const bundle = (x, w, h, c, d) =>
  `<g transform="translate(${x} ${118 - h})" stroke="${d}" stroke-width="1.2" stroke-linejoin="round">` +
  `<path d="M4 ${h}Q-3 ${h / 2} 5 8Q${w / 2} -3 ${w - 5} 8Q${w + 3} ${h / 2} ${w - 4} ${h}Z" fill="${c}"/>` +
  `<path d="M${w * 0.18} 7Q${w * 0.12} ${h / 2} ${w * 0.2} ${h}M${w * 0.84} 6Q${w * 0.9} ${h / 2} ${w * 0.8} ${h}" fill="none" opacity=".5"/>` +
  `<path d="M0 ${h * 0.52}Q${w / 2} ${h * 0.6} ${w} ${h * 0.5}" fill="none" stroke="#f0dcb0" stroke-width="3"/>` +
  `<path d="M${w * 0.5} 3Q${w * 0.53} ${h / 2} ${w * 0.5} ${h}" fill="none" stroke="#f0dcb0" stroke-width="3"/>` +
  `<path d="M${w / 2} ${h * 0.55}l-7 15M${w / 2} ${h * 0.55}l9 13" fill="none" stroke="#f0dcb0" stroke-width="2.4"/><circle cx="${w / 2}" cy="${h * 0.55}" r="4.5" fill="#f0dcb0"/></g>`;
writeFileSync(
  "public/themes/pichwai/bundles.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="118" viewBox="0 0 640 118">` +
    bundle(8, 118, 74, "#9a2620", "#4e0e0b") + bundle(22, 92, 40, "#b5762a", "#5c360c").replace('translate(22 78)', 'translate(22 6)') +
    bundle(138, 104, 92, "#a8322a", "#4e0e0b") + bundle(256, 132, 62, "#2d5844", "#10291d") +
    bundle(268, 108, 50, "#9a2620", "#4e0e0b").replace('translate(268 68)', 'translate(268 8)') +
    bundle(402, 96, 84, "#b5762a", "#5c360c") + bundle(510, 122, 70, "#a8322a", "#4e0e0b") +
    `</svg>\n`,
);
