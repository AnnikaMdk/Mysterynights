/**
 * Botanical leaves, painted once onto offscreen canvases.
 *
 * Nothing here is a vector icon. Each leaf is built the way a specimen plate
 * is: an outline grown along a bent midrib, a different half-width on each
 * side, a margin that wanders, then washes of colour laid over each other,
 * paper grain, the edge darkened where the pigment pools, and veins drawn
 * fine and tapering. Four species from Indian painting — peepal, mango,
 * ashoka and neem — each painted in several variants so no two leaves on
 * screen are the same.
 *
 * Painting is the expensive part, so it happens once per palette and is
 * cached for the life of the page. The animation only ever draws images.
 */

export type LeafPalette = {
  /** Base leaf colours as [hue, saturation, lightness]. */
  greens: [number, number, number][];
  /** An occasional ageing colour at the tip and edge. */
  age: [number, number, number];
  /** How strongly the veins show, 0–1. */
  veins: number;
};

export type LeafSprite = {
  /** The upper face and the paler underside, same size. */
  face: HTMLCanvasElement;
  back: HTMLCanvasElement;
  /** The sprite's own size in CSS pixels at scale 1. */
  w: number;
  h: number;
};

type Species = "peepal" | "mango" | "ashoka" | "neem";

type Shape = {
  /** Half-width along the midrib, base (0) to tip (1), as a fraction of W. */
  profile: [number, number][];
  /** Widest half-width as a fraction of the length. */
  width: number;
  /** Pairs of lateral veins. */
  veinPairs: number;
  /** How far the veins sweep toward the tip, 0–1. */
  veinSweep: number;
  /** Margin: wave count and depth, and teeth for neem. */
  waves: number;
  waveDepth: number;
  teeth: number;
  /** Heart-shaped base lobes. */
  lobes: number;
  /** A veining that closes into a loop just inside the edge. */
  looped: boolean;
};

const SHAPES: Record<Species, Shape> = {
  peepal: {
    profile: [[0, 0.28], [0.06, 0.62], [0.18, 0.93], [0.32, 1], [0.48, 0.9], [0.62, 0.66], [0.74, 0.36], [0.84, 0.12], [0.93, 0.035], [1, 0]],
    width: 0.46, veinPairs: 9, veinSweep: 0.55, waves: 7, waveDepth: 0.018, teeth: 0, lobes: 0.09, looped: true,
  },
  mango: {
    profile: [[0, 0], [0.07, 0.3], [0.22, 0.8], [0.42, 1], [0.62, 0.88], [0.8, 0.52], [0.93, 0.16], [1, 0]],
    width: 0.15, veinPairs: 16, veinSweep: 0.35, waves: 5, waveDepth: 0.06, teeth: 0, lobes: 0, looped: false,
  },
  ashoka: {
    profile: [[0, 0], [0.06, 0.4], [0.2, 0.85], [0.45, 1], [0.7, 0.8], [0.88, 0.38], [1, 0]],
    width: 0.1, veinPairs: 14, veinSweep: 0.4, waves: 9, waveDepth: 0.16, teeth: 0, lobes: 0, looped: false,
  },
  neem: {
    profile: [[0, 0], [0.08, 0.5], [0.3, 1], [0.55, 0.86], [0.8, 0.42], [1, 0]],
    width: 0.2, veinPairs: 9, veinSweep: 0.3, waves: 0, waveDepth: 0, teeth: 15, lobes: 0, looped: false,
  },
};

/** A small seeded generator, so a palette always paints the same leaves. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function profileAt(p: [number, number][], t: number) {
  if (t <= 0) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (t <= p[i][0]) {
      const [t0, v0] = p[i - 1];
      const [t1, v1] = p[i];
      const k = (t - t0) / (t1 - t0);
      // Smoothstep between points, so the outline has no corners.
      const s = k * k * (3 - 2 * k);
      return v0 + (v1 - v0) * s;
    }
  }
  return 0;
}

const hsl = ([h, s, l]: [number, number, number], a = 1) => `hsla(${h} ${s}% ${l}% / ${a})`;

let grain: HTMLCanvasElement | null = null;

/** Paper tooth: one tile of soft noise, laid over every leaf. */
function grainTile() {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  const r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + r() * 145;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grain = c;
  return c;
}

type Built = {
  outline: Path2D;
  mid: (t: number) => { x: number; y: number; nx: number; ny: number };
  half: (t: number, side: 1 | -1) => number;
};

/** The leaf points along +x: base at the left, tip at the right. */
function build(shape: Shape, L: number, r: () => number): Built {
  const W = L * shape.width * (0.88 + r() * 0.24);
  const bend = (r() - 0.5) * 0.22 * L + (shape.teeth ? 0.12 * L : 0);
  const asym = 0.84 + r() * 0.12; // one side is always a little narrower
  const wobblePhase = r() * Math.PI * 2;

  const mid = (t: number) => {
    const x = t * L;
    const y = bend * 4 * t * (1 - t);
    const dy = bend * 4 * (1 - 2 * t);
    const len = Math.hypot(L, dy);
    return { x, y, nx: -dy / len, ny: L / len };
  };

  const half = (t: number, side: 1 | -1) => {
    let w = profileAt(shape.profile, t) * W * (side === 1 ? 1 : asym);
    if (shape.waves) w *= 1 + Math.sin(t * shape.waves * Math.PI * 2 + wobblePhase + side) * shape.waveDepth;
    if (shape.teeth) {
      const k = (t * shape.teeth) % 1;
      w *= 1 - 0.07 * (1 - k) * Math.min(1, t * 5) * Math.min(1, (1 - t) * 6);
    }
    // A slow irregularity, as a real margin has.
    w *= 1 + Math.sin(t * 13 + wobblePhase * 2) * 0.015;
    return w;
  };

  const N = 140;
  const outline = new Path2D();
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const m = mid(t);
    const w = half(t, 1);
    pts.push([m.x + m.nx * w, m.y + m.ny * w]);
  }
  for (let i = N; i >= 0; i--) {
    const t = i / N;
    const m = mid(t);
    const w = half(t, -1);
    pts.push([m.x - m.nx * w, m.y - m.ny * w]);
  }
  // The cordate base of a peepal folds back past the stalk.
  if (shape.lobes) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i];
      const near = Math.max(0, 1 - x / (L * 0.12));
      pts[i] = [x - near * near * shape.lobes * L, y];
    }
  }
  outline.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) outline.lineTo(pts[i][0], pts[i][1]);
  outline.closePath();
  return { outline, mid, half };
}

function paintLeaf(
  species: Species,
  L: number,
  base: [number, number, number],
  palette: LeafPalette,
  seed: number,
  underside: boolean,
  scale: number,
): HTMLCanvasElement {
  const r = rng(seed);
  const shape = SHAPES[species];
  // The same seed for face and back, so the two share an outline.
  const b = build(shape, L, r);
  const pad = L * 0.16;
  const H = L * (shape.width * 2.6 + 0.28);
  const c = document.createElement("canvas");
  c.width = Math.ceil((L + pad * 2) * scale);
  c.height = Math.ceil(H * scale);
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  g.translate(pad, H / 2);

  const tone: [number, number, number] = underside
    ? [base[0] + 4, Math.max(8, base[1] - 12), Math.min(78, base[2] + 16)]
    : base;

  // Stalk.
  g.strokeStyle = hsl([tone[0] + 8, tone[1] - 4, tone[2] - 6], 0.9);
  g.lineCap = "round";
  g.lineWidth = L * 0.012;
  g.beginPath();
  g.moveTo(-pad * 0.85, L * 0.01);
  g.quadraticCurveTo(-pad * 0.4, -L * 0.012, L * 0.02, 0);
  g.stroke();

  g.save();
  g.clip(b.outline);

  // The first wash.
  g.fillStyle = hsl(tone);
  g.fillRect(-pad, -H / 2, L + pad * 2, H);

  // One half of the blade catches more light than the other, as on a plate.
  const lit = g.createLinearGradient(0, -L * shape.width, 0, L * shape.width);
  lit.addColorStop(0, hsl([tone[0] - 4, tone[1] + 4, tone[2] + 9], 0.55));
  lit.addColorStop(0.5, hsl(tone, 0));
  lit.addColorStop(1, hsl([tone[0] + 6, tone[1], tone[2] - 7], 0.45));
  g.fillStyle = lit;
  g.fillRect(-pad, -H / 2, L + pad * 2, H);

  // Layered blots: the mottling of watercolour drying unevenly.
  for (let i = 0; i < 70; i++) {
    const x = r() * L;
    const y = (r() - 0.5) * L * shape.width * 2;
    const rad = L * (0.03 + r() * 0.12);
    const dl = (r() - 0.5) * 16;
    const blot = g.createRadialGradient(x, y, 0, x, y, rad);
    blot.addColorStop(0, hsl([tone[0] + (r() - 0.5) * 14, tone[1] + (r() - 0.5) * 10, tone[2] + dl], 0.16));
    blot.addColorStop(1, hsl(tone, 0));
    g.fillStyle = blot;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Age at the tip, on some leaves only.
  if (!underside && r() < 0.35) {
    const tip = g.createRadialGradient(L, 0, 0, L, 0, L * (0.25 + r() * 0.25));
    tip.addColorStop(0, hsl(palette.age, 0.55));
    tip.addColorStop(1, hsl(palette.age, 0));
    g.fillStyle = tip;
    g.fillRect(-pad, -H / 2, L + pad * 2, H);
  }

  // Veins. Lighter than the blade on the face, more prominent beneath.
  const veinTone: [number, number, number] = [tone[0] - 10, tone[1] - 2, Math.min(88, tone[2] + (underside ? 26 : 20))];
  const strength = palette.veins * (underside ? 1.2 : 1);
  g.strokeStyle = hsl(veinTone, 0.55 * strength);
  g.lineCap = "round";

  for (let i = 1; i <= shape.veinPairs; i++) {
    const t0 = 0.04 + (i / (shape.veinPairs + 1)) * 0.84 + (r() - 0.5) * 0.02;
    for (const side of [1, -1] as const) {
      const m0 = b.mid(t0);
      const reach = 0.86 + r() * 0.08;
      const t1 = Math.min(0.98, t0 + shape.veinSweep * (1 - t0) * 0.6 + 0.03);
      const m1 = b.mid(t1);
      const w1 = b.half(t1, side) * reach;
      const ex = m1.x + m1.nx * w1 * side;
      const ey = m1.y + m1.ny * w1 * side;
      const cx = m0.x + m0.nx * b.half(t0, side) * 0.55 * side;
      const cy = m0.y + m0.ny * b.half(t0, side) * 0.55 * side;
      // Tapered: drawn three times, thinner and further each time.
      for (let k = 0; k < 3; k++) {
        const f = 1 - k * 0.3;
        g.lineWidth = L * 0.0042 * (1 - k * 0.32);
        g.globalAlpha = 0.8 - k * 0.15;
        g.beginPath();
        g.moveTo(m0.x, m0.y);
        g.quadraticCurveTo(cx, cy, m0.x + (ex - m0.x) * f, m0.y + (ey - m0.y) * f);
        g.stroke();
      }
      g.globalAlpha = 1;
      // Peepal veins bend and run into the next one near the edge.
      if (shape.looped && i < shape.veinPairs) {
        const t2 = 0.04 + ((i + 1) / (shape.veinPairs + 1)) * 0.84;
        const m2 = b.mid(Math.min(0.98, t2 + shape.veinSweep * (1 - t2) * 0.6));
        const w2 = b.half(t2, side) * 0.84;
        g.lineWidth = L * 0.0012;
        g.globalAlpha = 0.22;
        g.beginPath();
        g.moveTo(ex, ey);
        g.quadraticCurveTo(ex + L * 0.02, ey, m2.x + m2.nx * w2 * side, m2.y + m2.ny * w2 * side);
        g.stroke();
        g.globalAlpha = 1;
      }
      // A few hair-fine veinlets between.
      g.lineWidth = L * 0.0012;
      g.globalAlpha = 0.35;
      for (let j = 0; j < 3; j++) {
        const u = 0.25 + r() * 0.6;
        const px = m0.x + (ex - m0.x) * u;
        const py = m0.y + (ey - m0.y) * u;
        const len = L * (0.015 + r() * 0.025);
        const a = Math.atan2(ey - m0.y, ex - m0.x) + (r() < 0.5 ? 1 : -1) * (0.9 + r() * 0.6);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }

  // Midrib, tapering base to tip.
  g.fillStyle = hsl(veinTone, 0.75 * strength);
  g.beginPath();
  const S = 60;
  for (let i = 0; i <= S; i++) {
    const t = i / S;
    const m = b.mid(t);
    const w = L * 0.0085 * (1 - t * 0.85);
    if (i === 0) g.moveTo(m.x + m.nx * w, m.y + m.ny * w);
    else g.lineTo(m.x + m.nx * w, m.y + m.ny * w);
  }
  for (let i = S; i >= 0; i--) {
    const t = i / S;
    const m = b.mid(t);
    const w = L * 0.0085 * (1 - t * 0.85);
    g.lineTo(m.x - m.nx * w, m.y - m.ny * w);
  }
  g.closePath();
  g.fill();

  // Paper tooth over everything inside the leaf.
  g.globalCompositeOperation = "soft-light";
  g.globalAlpha = 0.5;
  const pat = g.createPattern(grainTile(), "repeat")!;
  g.fillStyle = pat;
  g.fillRect(-pad, -H / 2, L + pad * 2, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.restore();

  // Pigment pooling at the edge: a fine darker line, never an outline.
  g.strokeStyle = hsl([tone[0] + 6, tone[1] + 6, tone[2] - 12], 0.5);
  g.lineWidth = L * 0.0035;
  g.stroke(b.outline);

  return c;
}

const cache = new Map<string, LeafSprite[]>();

/**
 * The painted set for a palette. `scale` is the device pixel ratio, so the
 * sprites stay sharp on a retina screen.
 */
export function leafSprites(key: string, palette: LeafPalette, scale: number): LeafSprite[] {
  const id = `${key}@${scale}`;
  const hit = cache.get(id);
  if (hit) return hit;

  const plan: [Species, number][] = [
    ["peepal", 150], ["peepal", 130], ["peepal", 170],
    ["mango", 210], ["mango", 180], ["mango", 230],
    ["ashoka", 200], ["ashoka", 170],
    ["neem", 90], ["neem", 76], ["neem", 100], ["neem", 84],
  ];
  const out: LeafSprite[] = plan.map(([species, L], i) => {
    const base = palette.greens[i % palette.greens.length];
    const r = rng(1000 + i * 31);
    const jitter: [number, number, number] = [base[0] + (r() - 0.5) * 10, base[1] + (r() - 0.5) * 8, base[2] + (r() - 0.5) * 6];
    const seed = 50 + i * 97;
    const face = paintLeaf(species, L, jitter, palette, seed, false, scale);
    const back = paintLeaf(species, L, jitter, palette, seed, true, scale);
    return { face, back, w: face.width / scale, h: face.height / scale };
  });
  cache.set(id, out);
  return out;
}
