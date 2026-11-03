// The Old India motifs: lotus, a rose-ringed parakeet, a chhatri, a cusped
// arch and the card corners. Fine line with a light wash, as in an
// engraving that has been tinted by hand.
//
// Usage: node docs/themes/indian/motifs.mjs
// Prints a CSS block. It replaces everything between the MOTIFS markers in
// src/app/themes/indian.css.

const f = (n) => Math.round(n * 100) / 100;

const INK = {
  lotus: "rgb(156,66,87)",
  lotusWash: "rgba(214,140,156,0.22)",
  lotusBack: "rgba(214,130,148,0.42)",
  lotusFront: "rgba(248,226,230,0.94)",
  leaf: "rgb(84,110,62)",
  leafWash: "rgba(127,148,102,0.2)",
  stone: "rgb(110,118,96)",
  stoneWash: "rgba(214,200,160,0.18)",
  bird: "rgb(62,96,44)",
  birdWash: "rgba(120,170,90,0.3)",
  beak: "rgba(192,80,74,0.8)",
};

function petal(h, w, rot, x = 0, y = 0) {
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 C${f(w * 0.95)} ${f(-h * 0.28)} ${f(w * 0.62)} ${f(-h * 0.82)} 0 ${-h} C${f(-w * 0.62)} ${f(-h * 0.82)} ${f(-w * 0.95)} ${f(-h * 0.28)} 0 0Z"/>` +
    `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 ${f(-h * 0.08)} Q${f(w * 0.08)} ${f(-h * 0.5)} 0 ${f(-h * 0.9)}" fill="none" opacity="0.45"/>`;
}

/** A lotus in side view, the way pichwai paints it: back petals, then front. */
function lotus(x, y, s, open = 1) {
  const back = [-62, -38, -14, 14, 38, 62].map((a, i) => petal(30 * s * (i % 2 ? 0.95 : 0.85), 9 * s, a * open, x, y)).join("");
  const front = [-28, 0, 28].map((a) => petal(34 * s, 11 * s, a * open, x, y + 2 * s)).join("");
  const g = `stroke="${INK.lotus}" stroke-width="0.8" stroke-opacity="0.6" stroke-linejoin="round"`;
  return `<g fill="${INK.lotusBack}" ${g}>${back}</g><g fill="${INK.lotusFront}" ${g}>${front}</g>`;
}

function bud(x, y, s, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${INK.lotusWash}" stroke="${INK.lotus}" stroke-width="0.8" stroke-opacity="0.6">` +
    `<path d="M0 0 C${f(7 * s)} ${f(-8 * s)} ${f(5 * s)} ${f(-20 * s)} 0 ${f(-26 * s)} C${f(-5 * s)} ${f(-20 * s)} ${f(-7 * s)} ${f(-8 * s)} 0 0Z"/>` +
    `<path d="M0 ${f(-2 * s)} Q${f(1.5 * s)} ${f(-13 * s)} 0 ${f(-24 * s)}" fill="none" opacity="0.5"/></g>`;
}

/** A lotus pad seen at a slant: an ellipse with its notch and veins. */
function pad(x, y, rx, ry, rot) {
  const veins = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + 0.35;
    return `M0 0 L${f(Math.cos(a) * rx * 0.9)} ${f(Math.sin(a) * ry * 0.9)}`;
  }).join(" ");
  return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${INK.leafWash}" stroke="${INK.leaf}" stroke-width="0.8" stroke-opacity="0.55">` +
    `<path d="M0 0 L${f(rx * 0.96)} ${f(-ry * 0.28)} A${rx} ${ry} 0 1 0 ${f(rx * 0.96)} ${f(ry * 0.28)} Z"/>` +
    `<path d="${veins}" fill="none" opacity="0.4"/></g>`;
}

function stem(d) {
  return `<path d="${d}" fill="none" stroke="${INK.leaf}" stroke-width="1" stroke-opacity="0.5"/>`;
}

/** A rose-ringed parakeet, perched, facing left. */
function parakeet(x, y, s, flip = false) {
  const t = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  return `<g transform="${t}" stroke="${INK.bird}" stroke-width="${f(0.9 / s)}" stroke-opacity="0.7" stroke-linejoin="round" stroke-linecap="round">` +
    // tail, long and tapering
    `<path d="M10 20 C18 34 26 50 38 66 C30 52 20 36 14 22Z" fill="${INK.birdWash}"/>` +
    `<path d="M12 21 C20 38 30 54 44 70" fill="none" opacity="0.6"/>` +
    // body
    `<path d="M-4 -6 C-10 4 -6 18 8 24 C16 20 18 8 12 -2 C8 -8 0 -10 -4 -6Z" fill="${INK.birdWash}"/>` +
    // wing
    `<path d="M2 0 C10 2 16 10 14 20 C10 14 4 8 2 0Z" fill="${INK.birdWash}" opacity="0.9"/>` +
    `<path d="M4 4 C9 7 12 11 13 16 M5 8 C9 10 11 13 12 17" fill="none" opacity="0.5"/>` +
    // head
    `<circle cx="-4" cy="-10" r="6.5" fill="${INK.birdWash}"/>` +
    // the ring at the neck, rose and black
    `<path d="M-9 -6 C-6 -2 0 -2 3 -6" fill="none" stroke="rgb(196,110,130)" stroke-opacity="0.85"/>` +
    // beak, hooked, red
    `<path d="M-10 -12 C-15 -12 -16 -7 -13 -5 C-12 -7 -11 -8 -9.5 -8Z" fill="${INK.beak}" stroke="rgb(150,60,52)"/>` +
    `<circle cx="-5.5" cy="-11.5" r="0.9" fill="rgb(40,40,30)" stroke="none"/>` +
    // feet on the perch
    `<path d="M2 23 L0 27 M6 24 L6 28" fill="none"/>` +
    `</g>`;
}

/** A chhatri: plinth, slender pillars, cusped arch, eave, drum, dome, finial. */
function chhatri() {
  const p = [];
  const S = `stroke="${INK.stone}" stroke-width="0.9" stroke-opacity="0.55" fill="${INK.stoneWash}" stroke-linejoin="round"`;
  p.push(`<g ${S}>`);
  p.push(`<rect x="10" y="236" width="180" height="14"/><rect x="18" y="226" width="164" height="10"/>`);
  for (const x of [28, 64, 128, 164]) p.push(`<rect x="${x}" y="140" width="8" height="86"/><rect x="${x - 3}" y="136" width="14" height="5"/><rect x="${x - 3}" y="221" width="14" height="5"/>`);
  // cusped arches between the pillars
  const arch = (x0, x1) => {
    const mid = (x0 + x1) / 2;
    const top = 152;
    const n = 5;
    let d = `M${x0} 200`;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const ax = x0 + (x1 - x0) * t;
      const ay = 200 - Math.sin(Math.PI * t) * (200 - top) - (t > 0.4 && t < 0.6 ? 6 : 0);
      pts.push([ax, ay]);
    }
    for (let i = 1; i < pts.length; i++) {
      const r = f(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * 0.55);
      d += ` A${r} ${r} 0 0 1 ${f(pts[i][0])} ${f(pts[i][1])}`;
    }
    return `<path d="${d}" fill="none"/>` + `<path d="M${mid - 2} ${top - 8} L${mid} ${top - 14} L${mid + 2} ${top - 8}" fill="none"/>`;
  };
  p.push(arch(36, 64), arch(72, 128), arch(136, 164));
  // eave, sloping
  p.push(`<path d="M0 136 L200 136 L184 118 L16 118Z"/>`);
  p.push(`<path d="M8 128 L192 128" fill="none" opacity="0.5"/>`);
  // drum and lotus band
  p.push(`<rect x="44" y="104" width="112" height="14"/>`);
  for (let x = 50; x < 154; x += 12) p.push(`<path d="M${x} 104 Q${x + 6} 96 ${x + 12} 104" fill="none" opacity="0.6"/>`);
  // dome with ribs
  p.push(`<path d="M48 104 C48 50 152 50 152 104Z"/>`);
  for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) p.push(`<path d="M${f(100 + k * 52)} 104 Q${f(100 + k * 30)} 66 100 58" fill="none" opacity="0.45"/>`);
  // finial: inverted lotus, kalash, spike
  p.push(`<path d="M86 60 Q100 46 114 60Z"/><circle cx="100" cy="44" r="6"/><path d="M100 38 L100 20" fill="none"/><circle cx="100" cy="28" r="2.4"/>`);
  p.push(`</g>`);
  p.push(parakeet(176, 98, 0.8));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 10 230 244">${p.join("")}</svg>`;
}

/** A lotus pond in the corner of the ground. */
function pond() {
  const g = [];
  g.push(stem("M70 300 C66 250 76 210 92 176"), stem("M150 300 C150 262 142 236 128 214"), stem("M30 300 C34 268 40 250 48 238"), stem("M200 300 C204 280 212 266 224 256"));
  g.push(pad(40, 268, 54, 16, -6), pad(150, 284, 64, 18, 4), pad(238, 276, 40, 12, -3), pad(96, 252, 30, 9, 8));
  g.push(lotus(92, 178, 1.6), lotus(128, 216, 1.15, 0.85));
  g.push(bud(48, 240, 1.2, -12), bud(224, 258, 1, 14));
  // water, a few strokes
  g.push(`<g fill="none" stroke="${INK.leaf}" stroke-opacity="0.28" stroke-width="0.8"><path d="M0 296 Q30 292 60 296 T120 296"/><path d="M150 300 Q180 296 210 300 T270 300"/><path d="M20 306 Q50 302 80 306"/></g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 104 290 208">${g.join("")}</svg>`;
}

/** The crest over a story slide: a cusped arch, a lotus at its apex, a parakeet on one side. */
function crest() {
  const W = 320, H = 70, base = 64, top = 18;
  const n = 9;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // A pointed arch: two arcs meeting in a point at the top.
    const k = Math.abs(t - 0.5) * 2;
    pts.push([40 + (W - 80) * t, top + (base - top) * Math.pow(k, 1.6)]);
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const r = f(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * 0.56);
    d += ` A${r} ${r} 0 0 0 ${f(pts[i][0])} ${f(pts[i][1])}`;
  }
  const outer = `M30 ${base + 2} Q${W / 2} ${top - 30} ${W - 30} ${base + 2}`;
  const s = [];
  s.push(`<g fill="none" stroke="${INK.stone}" stroke-width="0.9" stroke-opacity="0.6"><path d="${d}"/><path d="${outer}" opacity="0.5"/><path d="M14 ${base + 2} L${W - 14} ${base + 2}" opacity="0.6"/></g>`);
  // leaves at the springers
  for (const [x, dir] of [[30, -1], [W - 30, 1]]) {
    s.push(`<g fill="${INK.leafWash}" stroke="${INK.leaf}" stroke-width="0.8" stroke-opacity="0.6"><path d="M${x} ${base} C${x + dir * 6} ${base - 12} ${x + dir * 18} ${base - 14} ${x + dir * 22} ${base - 8} C${x + dir * 14} ${base - 4} ${x + dir * 6} ${base - 2} ${x} ${base}Z"/></g>`);
  }
  s.push(lotus(W / 2, top - 2, 0.62));
  s.push(parakeet(W - 52, base - 12, 0.5));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -12 ${W} ${H + 48}">${s.join("")}</svg>`;
}

/** A card corner: a lotus bud between two curling leaves, in the top-left. */
function corner(rot) {
  const body =
    `<g fill="${INK.leafWash}" stroke="${INK.leaf}" stroke-width="0.8" stroke-opacity="0.65" stroke-linejoin="round">` +
    `<path d="M3 3 C10 4 18 6 22 3 C18 9 10 9 3 3Z"/><path d="M3 3 C4 10 6 18 3 22 C9 18 9 10 3 3Z"/></g>` +
    bud(4, 4, 0.55, 135);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26"><g transform="rotate(${rot} 13 13)">${body}</g></svg>`;
}

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " "))}")`;

const out = [
  `    --pw-corner-tl: ${uri(corner(0))};`,
  `    --pw-corner-tr: ${uri(corner(90))};`,
  `    --pw-corner-br: ${uri(corner(180))};`,
  `    --pw-corner-bl: ${uri(corner(270))};`,
  `    --pw-crest: ${uri(crest())};`,
  `    --pw-pond: ${uri(pond())};`,
  `    --pw-chhatri: ${uri(chhatri())};`,
];
console.log(out.join("\n"));
